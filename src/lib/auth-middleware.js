import { createMiddleware, createServerOnlyFn } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";
import { createBackend } from "@/api/backend";
import { supabase } from "@/api/supabaseClient";
import { bearerToken, createRequestClient, getServiceClient, userFromToken } from "@/lib/supabase-admin.server";
import { generateImage, generateVideo, invokeLLM, readStoredDocument } from "@/lib/ai.server";
import { AI_COST, assertAiAllowed, recordAiUse } from "@/lib/billing.server";

// Every server function and server route gets `context.getBackend()`: the app's
// data layer acting as the visitor whose Supabase access token the call carried,
// plus `asServiceRole` for the few jobs that must bypass row-level security after
// they have checked the caller themselves (AI calls, signed file links).
export const buildBackend = createServerOnlyFn(async (token) => {
  const visitor = createBackend(createRequestClient(token));
  const admin = createBackend(await getServiceClient());
  // Every signed-in AI call is checked against the plan first — its daily request
  // limit and its monthly credits — and charged afterwards. A job with no visitor
  // behind it (an automation running on its own) belongs to nobody's allowance.
  const charged = (run, credits) => async (args) => {
    const user = await userFromToken(token);
    if (!user) return run(args);
    await assertAiAllowed(user.id);
    const result = await run(args);
    await recordAiUse(user.id, credits);
    return result;
  };

  const serviceRole = {
    ...admin,
    integrations: {
      Core: {
        ...admin.integrations.Core,
        InvokeLLM: charged(invokeLLM, AI_COST.text),
        GenerateImage: charged(generateImage, AI_COST.image),
        GenerateVideo: charged(generateVideo, AI_COST.video),
        // Turns a stored document's bytes into Markdown, so an upload's real
        // words reach the model instead of being dropped.
        ConvertDocument: ({ file_uri }) => readStoredDocument(file_uri),
      },
    },
  };
  return { ...visitor, token, asServiceRole: serviceRole };
});

// The server-only modules above may only be reached from a server boundary, so this stays one too;
// each caller passes the request it already holds instead of reading it here.
const withGetBackend = createServerOnlyFn((next, request) => {
  const token = bearerToken(request);
  return next({ context: { token, getBackend: () => buildBackend(token) } });
});

// Applied to every server function by src/start.js: the browser attaches the
// visitor's Supabase access token, so `context.getBackend()` acts as that visitor
// and row-level security applies. Anonymous visitors send nothing.
export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    if (typeof window === "undefined") return next({ headers: {} });
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  })
  .server(({ next }) => withGetBackend(next, getRequest()));

// Applied to every request by src/start.js, so a server route handler
// (`server.handlers`) receives the same `context.getBackend()` as a server function.
export const requestMiddleware = createMiddleware({ type: "request" }).server(({ next, request }) =>
  withGetBackend(next, request),
);

// Neither middleware authenticates anyone. Add this to a server function that
// needs a signed-in caller; it rejects anonymous callers and sets `context.user`:
//   createServerFn().middleware([requireUser]).handler(({ context }) => context.user.id)
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next, context }) => {
  const user = await userFromToken(context.token);
  if (!user) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  return next({ context: { user } });
});

// The same for a server route: `server: { middleware: [requireUserRoute], handlers }` answers
// anonymous callers with 401 and sets `context.user`. Only on src/routes/api/* files: a route's
// middleware also runs for every route under it, and page navigations carry no token.
export const requireUserRoute = createMiddleware({ type: "request" }).server(async ({ next, context }) => {
  const user = await userFromToken(context.token);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return next({ context: { user } });
});

// Routes under src/routes/api/public-routes/ answer anyone (webhooks, OAuth callbacks,
// signed download links), so one whose caller can prove itself uses this middleware.
// `verify({ request, context })` checks a signature, shared secret or signed token on a
// copy of the request (the body stays readable) and returns the verified caller, or null
// for a 401:  server: { middleware: [verifyCaller(verifyStripeSignature)], handlers }
export const verifyCaller = (verify) =>
  createMiddleware({ type: "request" }).server(async ({ next, request, context }) => {
    const caller = await verify({ request: request.clone(), context });
    if (!caller) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return next({ context: { caller } });
  });
