import { FILES_BUCKET, MEDIA_BUCKET, supabase } from "@/api/supabaseClient";
import { whenWorkspaceId } from "@/lib/workspace-scope";

// The records that belong to one workspace: the files in Storage, the documents
// and designs written in the app, and the chapters inside them. Reads see the
// workspace the menu has selected and writes are filed under it, so each
// workspace keeps its own work.
const WORKSPACE_TABLES = new Set(["doc_files", "books", "chapters"]);

// The app's backend, on Supabase. `backend` keeps the shape the pages already
// call (entities, auth, integrations.Core) so the data layer stays the same
// while the storage underneath is Supabase tables, Supabase Storage and — for
// anything that spends AI credits — the app's own server functions.
export const TABLES = {
  Workspace: "workspaces",
  Book: "books",
  Chapter: "chapters",
  ChapterVersion: "chapter_versions",
  Asset: "assets",
  DocFile: "doc_files",
  Notification: "notifications",
  BookIdea: "book_ideas",
  FormResponse: "form_responses",
  User: "profiles",
};

const LIKE_ESCAPES = { "%": "\\%", _: "\\_", "\\": "\\\\" };

function fail(error, fallback) {
  const err = new Error(error?.message || fallback || "Something went wrong.");
  err.status = error?.code === "PGRST116" ? 404 : Number(error?.status) || 400;
  err.data = { extra_data: { reason: error?.code } };
  return err;
}

function escapeLike(value) {
  return String(value ?? "").replace(/[%_\\]/g, (match) => LIKE_ESCAPES[match]);
}

// Base44 filters ({ field: value }, { field: { $regex, $options } }, $in, $ne,
// $gt/$gte/$lt/$lte, $exists) become PostgREST filters.
function applyFilters(query, filters) {
  for (const [field, condition] of Object.entries(filters || {})) {
    if (condition === undefined) continue;
    if (condition && typeof condition === "object" && !Array.isArray(condition)) {
      if ("$regex" in condition) query = query.ilike(field, `%${escapeLike(condition.$regex)}%`);
      else if ("$ne" in condition) query = query.neq(field, condition.$ne);
      else if ("$in" in condition) query = query.in(field, condition.$in);
      else if ("$nin" in condition) query = query.not(field, "in", `(${condition.$nin.join(",")})`);
      else if ("$gt" in condition) query = query.gt(field, condition.$gt);
      else if ("$gte" in condition) query = query.gte(field, condition.$gte);
      else if ("$lt" in condition) query = query.lt(field, condition.$lt);
      else if ("$lte" in condition) query = query.lte(field, condition.$lte);
      else if ("$exists" in condition) query = condition.$exists ? query.not(field, "is", null) : query.is(field, null);
      else query = query.eq(field, condition);
    } else if (condition === null) {
      query = query.is(field, null);
    } else if (Array.isArray(condition)) {
      query = query.in(field, condition);
    } else {
      query = query.eq(field, condition);
    }
  }
  return query;
}

// "-updated_date" (newest first) or "position", and an array of either.
function applySort(query, sort) {
  const parts = (Array.isArray(sort) ? sort : sort ? [sort] : []).filter(Boolean);
  for (const part of parts) {
    const descending = String(part).startsWith("-");
    const column = String(part).replace(/^[-+]/, "");
    if (!column) continue;
    query = query.order(column, { ascending: !descending });
  }
  return query;
}

function applyUpdate(values) {
  const patch = values && values.$set ? values.$set : values || {};
  const { id, created_date, created_by_id, user_id, ...rest } = patch;
  return rest;
}

export function createEntityApi(client, table) {
  const scoped = WORKSPACE_TABLES.has(table);

  const inWorkspace = async (values) => {
    if (!scoped) return values;
    const workspaceId = values.workspace_id || (await whenWorkspaceId());
    return workspaceId ? { ...values, workspace_id: workspaceId } : values;
  };

  const select = async (filters, options = {}) => {
    let query = client.from(table).select("*", { count: "exact" });
    if (scoped) {
      const workspaceId = await whenWorkspaceId();
      if (workspaceId) query = query.eq("workspace_id", workspaceId);
    }
    query = applySort(applyFilters(query, filters), options.sort);
    const limit = Number(options.limit) || 1000;
    const skip = Number(options.skip) || 0;
    query = query.range(skip, skip + limit - 1);
    const { data, error, count } = await query;
    if (error) throw fail(error, "We couldn't load that.");
    return { items: data ?? [], total: count ?? data?.length ?? 0 };
  };

  return {
    // list({ sort, limit }) and the older list("-updated_date", 30) both work.
    list(options = {}, maybeLimit) {
      if (typeof options === "string" || options === undefined) {
        return select({}, { sort: options, limit: maybeLimit });
      }
      return select({}, options);
    },
    filter(filters, options = {}) {
      return select(filters, options);
    },
    async get(id) {
      const { data, error } = await client.from(table).select("*").eq("id", id).maybeSingle();
      if (error) throw fail(error, "We couldn't load that.");
      if (!data) {
        const missing = new Error("Not found");
        missing.status = 404;
        throw missing;
      }
      return data;
    },
    async create(values) {
      const { data, error } = await client.from(table).insert(await inWorkspace(values)).select().single();
      if (error) throw fail(error, "We couldn't save that.");
      return data;
    },
    async update(id, values) {
      const { data, error } = await client.from(table).update(applyUpdate(values)).eq("id", id).select().single();
      if (error) throw fail(error, "We couldn't save that.");
      return data;
    },
    async delete(id) {
      const { error } = await client.from(table).delete().eq("id", id);
      if (error) throw fail(error, "We couldn't delete that.");
      return true;
    },
    async deleteMany(filters = {}) {
      const { error } = await client.from(table).delete().match(filters);
      if (error) throw fail(error, "We couldn't delete those.");
      return true;
    },
    async updateMany(filters = {}, values = {}) {
      const { error } = await client.from(table).update(applyUpdate(values)).match(filters);
      if (error) throw fail(error, "We couldn't update those.");
      return true;
    },
    async bulkCreate(rows = []) {
      const filed = await Promise.all(rows.map((row) => inWorkspace(row)));
      const { data, error } = await client.from(table).insert(filed).select();
      if (error) throw fail(error, "We couldn't save those.");
      return data ?? [];
    },
    async bulkUpdate(rows = []) {
      const filed = await Promise.all(rows.map((row) => inWorkspace(row)));
      const { data, error } = await client.from(table).upsert(filed).select();
      if (error) throw fail(error, "We couldn't save those.");
      return data ?? [];
    },
    async count(filters = {}) {
      let query = client.from(table).select("id", { count: "exact", head: true });
      if (scoped) {
        const workspaceId = await whenWorkspaceId();
        if (workspaceId) query = query.eq("workspace_id", workspaceId);
      }
      query = applyFilters(query, filters);
      const { count, error } = await query;
      if (error) throw fail(error, "We couldn't count those.");
      return count ?? 0;
    },
  };
}

export function createEntities(client) {
  return Object.fromEntries(Object.entries(TABLES).map(([name, table]) => [name, createEntityApi(client, table)]));
}

function safeName(name) {
  return String(name || "file")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-80);
}

async function currentUserId(client) {
  const { data } = await client.auth.getSession();
  const id = data?.session?.user?.id;
  if (!id) {
    const error = new Error("Sign in to upload files.");
    error.status = 401;
    throw error;
  }
  return id;
}

async function upload(client, bucket, file, { public: isPublic }) {
  const userId = await currentUserId(client);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(file.name)}`;
  const { error } = await client.storage.from(bucket).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) throw fail(error, "We couldn't upload that file.");
  if (isPublic) {
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return { file_url: data.publicUrl, file_uri: `${bucket}/${path}` };
  }
  return { file_uri: `${bucket}/${path}` };
}

function splitUri(fileUri) {
  const value = String(fileUri || "");
  const [bucket, ...rest] = value.split("/");
  if (bucket === MEDIA_BUCKET || bucket === FILES_BUCKET) return { bucket, path: rest.join("/") };
  return { bucket: FILES_BUCKET, path: value };
}

// Everything a page calls that is not an entity. InvokeLLM, GenerateImage and
// GenerateVideo live on the server (they hold the AI credentials), so the browser
// reaches them through the app's own server functions instead.
export function createIntegrations(client) {
  const notOnTheServer = (name) => async () => {
    throw new Error(`${name} runs on the server only.`);
  };

  return {
    Core: {
      UploadPublicFile: ({ file }) => upload(client, MEDIA_BUCKET, file, { public: true }),
      UploadPrivateFile: ({ file }) => upload(client, FILES_BUCKET, file, { public: false }),
      async CreateFileSignedUrl({ file_uri, expires_in = 300 }) {
        const { bucket, path } = splitUri(file_uri);
        const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expires_in);
        if (error) throw fail(error, "We couldn't open that file.");
        return { signed_url: data.signedUrl };
      },
      InvokeLLM: notOnTheServer("The AI assistant"),
      GenerateImage: notOnTheServer("Image generation"),
      GenerateVideo: notOnTheServer("Video generation"),
    },
  };
}

export const AUTH_TOKEN_KEY_PREFIX = "sb-";

// A synchronous "is there a stored session" check, so the auth query can answer
// anonymously without a round trip before the session is restored.
function hasStoredSession() {
  if (typeof window === "undefined") return false;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(AUTH_TOKEN_KEY_PREFIX) && key.endsWith("-auth-token")) {
        return !!window.localStorage.getItem(key);
      }
    }
  } catch {
    return false;
  }
  return false;
}

function origin() {
  return typeof window === "undefined" ? "" : window.location.origin;
}

export function createAuth(client) {
  return {
    hasToken: hasStoredSession,
    async me() {
      const { data, error } = await client.auth.getUser();
      if (error || !data?.user) {
        const err = new Error("Unauthorized");
        err.status = 401;
        throw err;
      }
      const user = data.user;
      const { data: profile } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
      return {
        id: user.id,
        email: user.email,
        full_name: profile?.full_name || user.user_metadata?.full_name || "",
        role: profile?.role || "user",
        created_date: user.created_at,
      };
    },
    async setToken(accessToken, refreshToken) {
      const { error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      if (error) throw fail(error, "We couldn't start your session.");
    },
    async logout(url) {
      await client.auth.signOut();
      if (url && typeof window !== "undefined") window.location.href = url;
    },
    redirectToLogin(returnTo) {
      if (typeof window === "undefined") return;
      const search = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
      window.location.assign(`/login${search}`);
    },
    loginWithPassword({ email, password }) {
      return client.auth.signInWithPassword({ email, password });
    },
    register({ email, password }) {
      return client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${origin()}/auth/callback` },
      });
    },
    sendLoginCode(email) {
      return client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    },
    verifyOtp({ email, otpCode, type = "email" }) {
      return client.auth.verifyOtp({ email, token: otpCode, type });
    },
    resendOtp(email) {
      return client.auth.resend({ type: "signup", email });
    },
    resetPasswordRequest(email) {
      return client.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/reset-password` });
    },
    async resetPassword({ resetToken, newPassword }) {
      const { error } = await client.auth.verifyOtp({ token_hash: resetToken, type: "recovery" });
      if (error) throw fail(error, "That reset link has expired. Ask for a new one.");
      const { error: updateError } = await client.auth.updateUser({ password: newPassword });
      if (updateError) throw fail(updateError, "We couldn't set that password.");
      return { ok: true };
    },
    loginWithProvider(provider, returnTo) {
      const back = `${origin()}/auth/callback${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
      return client.auth.signInWithOAuth({ provider, options: { redirectTo: back } });
    },
  };
}

export function createBackend(client) {
  return {
    entities: createEntities(client),
    integrations: createIntegrations(client),
    auth: createAuth(client),
  };
}

export const backend = createBackend(supabase);
