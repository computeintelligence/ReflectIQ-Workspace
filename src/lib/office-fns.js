import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  answersErrors, componentsOf, formStatus, formatAnswer, isEmpty, isLayout, publicSchema, scoreAnswers, visibleComponents,
  withCalculations,
} from "@/lib/forms/form-logic";
import { getServiceClient } from "@/lib/supabase-admin.server";

const Id = z.string().min(1).max(80);
const FILES = "files";
const MAX_ROWS = 1000;

const problem = (message, status) => Object.assign(new Error(message), { status });

// A form belongs to the person who created it; a record migrated in from an
// older workspace can carry the owner on `user_id` instead.
function ownsForm(form, userId) {
  return Boolean(form) && Boolean(userId) && (form.created_by_id === userId || form.user_id === userId);
}

const ownerOf = (form) => form.user_id || form.created_by_id || "";

async function readForm(admin, fileId) {
  if (!z.uuid().safeParse(fileId).success) return null;
  const { data } = await admin.from("doc_files").select("*").eq("id", fileId).eq("kind", "form").maybeSingle();
  return data;
}

async function ownForm(admin, fileId, userId) {
  const form = await readForm(admin, fileId);
  if (!ownsForm(form, userId)) throw problem("That form isn't yours to read.", 403);
  return form;
}

async function countAnswers(admin, fileId) {
  const { count, error } = await admin.from("form_responses").select("id", { count: "exact", head: true }).eq("form_id", fileId);
  if (error) throw problem("We couldn't count the answers.", 500);
  return count || 0;
}

async function statusOf(admin, form) {
  const settings = form.snapshot?.settings || {};
  const count = Number(settings.limit) > 0 ? await countAnswers(admin, form.id) : 0;
  return formStatus(settings, count);
}

const uploadFolder = (form) => `${ownerOf(form)}/form-uploads/${form.id}`;

// The public side of a form: only what a visitor needs in order to answer it.
// The form itself belongs to its author, so this reads it with the service role
// and returns the title, the description and the fields, never the record. The
// quiz answers stay behind, and a form that is closed sends no questions at all.
export const getPublicForm = createServerFn({ method: "GET" })
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data }) => {
    const admin = await getServiceClient();
    const form = await readForm(admin, data.fileId);
    if (!form?.snapshot) return null;

    const status = await statusOf(admin, form);
    const schema = publicSchema(form.snapshot);
    return {
      id: form.id,
      title: form.title || "Untitled form",
      description: form.description || "",
      status,
      schema: status === "open" ? schema : { ...schema, components: [] },
    };
  });

// The answers to one of the caller's own forms, read with the service role only
// after the form is shown to belong to them. The questions come back with the
// answers, so the page is headed with what was asked rather than field keys.
export const listFormResponses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const form = await ownForm(admin, data.fileId, context.user.id);
    const { data: rows, count, error } = await admin
      .from("form_responses")
      .select("id, created_date, data, meta", { count: "exact" })
      .eq("form_id", data.fileId)
      .order("created_date", { ascending: false })
      .limit(MAX_ROWS);
    if (error) throw problem("We couldn't load the responses.", 500);

    return {
      title: form.title || "Untitled form",
      components: componentsOf(form.snapshot).filter((component) => !isLayout(component)),
      settings: form.snapshot?.settings || {},
      responses: rows.map((row) => ({ ...row, data: row.data || {}, meta: row.meta || {} })),
      // How many answers the form has, even when only the newest are sent.
      total: count ?? rows.length,
    };
  });

export const countFormResponses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    await ownForm(admin, data.fileId, context.user.id);
    return { count: await countAnswers(admin, data.fileId) };
  });

// Every form's answer count and its newest answer, for the Forms page.
export const listFormStats = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const admin = await getServiceClient();
    const { data: forms, error } = await admin
      .from("doc_files").select("id").eq("kind", "form").eq("user_id", context.user.id)
      .order("updated_date", { ascending: false }).limit(200);
    if (error) throw problem("We couldn't load your forms.", 500);

    const week = new Date(Date.now() - 7 * 86400000).toISOString();
    const stats = await Promise.all(
      forms.map(async ({ id }) => {
        const answers = () => admin.from("form_responses");
        const [all, recent] = await Promise.all([
          answers().select("created_date", { count: "exact" }).eq("form_id", id).order("created_date", { ascending: false }).limit(1),
          answers().select("id", { count: "exact", head: true }).eq("form_id", id).gte("created_date", week),
        ]);
        return [id, { count: all.count || 0, last: all.data?.[0]?.created_date || null, week: recent.count || 0 }];
      })
    );
    return Object.fromEntries(stats);
  });

export const deleteFormResponses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id, ids: z.array(z.uuid()).min(1).max(200) }))
  .handler(async ({ data, context }) => {
    const admin = await getServiceClient();
    const form = await ownForm(admin, data.fileId, context.user.id);
    const { data: rows, error } = await admin
      .from("form_responses").delete().eq("form_id", form.id).in("id", data.ids).select("data");
    if (error) throw problem("We couldn't delete those answers.", 500);

    // The files sent with an answer go with it.
    const folder = `${uploadFolder(form)}/`;
    const paths = rows
      .flatMap((row) => Object.values(row.data || {}))
      .flatMap((value) => (Array.isArray(value) ? value : []))
      .map((file) => String(file?.uri || "").replace(`${FILES}/`, ""))
      .filter((path) => path.startsWith(folder));
    if (paths.length) await admin.storage.from(FILES).remove(paths);
    return { deleted: rows.length };
  });

const cleanName = (name) =>
  String(name || "file").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-80) || "file";

// Where a visitor's file goes: a private folder under the form owner, reachable
// only through a one-off upload link made for a file question that exists.
export const createFormUpload = createServerFn({ method: "POST" })
  .validator(z.object({ fileId: Id, key: z.string().max(80), name: z.string().max(200), size: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const admin = await getServiceClient();
    const form = await readForm(admin, data.fileId);
    if (!form || (await statusOf(admin, form)) !== "open") throw problem("This form isn't taking answers.", 403);
    const question = componentsOf(form.snapshot).find((component) => component.key === data.key && component.type === "file");
    if (!question) throw problem("That question doesn't take files.", 400);
    const cap = Math.min(Number(question.maxMb) || 10, 25);
    if (data.size > cap * 1024 * 1024) throw problem(`Choose a file under ${cap} MB.`, 413);

    const path = `${uploadFolder(form)}/${crypto.randomUUID()}-${cleanName(data.name)}`;
    const { data: link, error } = await admin.storage.from(FILES).createSignedUploadUrl(path);
    if (error) throw problem("We couldn't take that file. Try again.", 500);
    return { path, token: link.token, uri: `${FILES}/${path}` };
  });

// Files are checked where they landed: in this form's own folder, within the
// size the question allows. Anything else is dropped from the answer.
async function keepRealFiles(admin, form, component, value) {
  const cap = Math.min(Number(component.maxMb) || 10, 25) * 1024 * 1024;
  const folder = `${uploadFolder(form)}/`;
  const kept = [];
  for (const file of (Array.isArray(value) ? value : []).slice(0, Math.min(Number(component.maxFiles) || 1, 10))) {
    const path = String(file?.uri || "").replace(`${FILES}/`, "");
    if (!path.startsWith(folder) || path.includes("..")) continue;
    const { data: info } = await admin.storage.from(FILES).info(path);
    if (!info) continue;
    if (Number(info.size) > cap) {
      await admin.storage.from(FILES).remove([path]);
      continue;
    }
    kept.push({ name: String(file.name || "File").slice(0, 200), size: Number(info.size) || 0, type: info.contentType || "", uri: `${FILES}/${path}` });
  }
  return kept;
}

// A stranger's answers, checked against the form as it stands now: only the
// questions they could see, only answers the questions allow. The form owner is
// recorded on the response so the owner, and nobody else, can read it afterwards.
export const submitFormResponse = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fileId: Id,
      data: z.record(z.string().max(80), z.any()),
      seconds: z.number().min(0).max(86400).optional(),
      trap: z.string().max(200).optional(),
    })
  )
  .handler(async ({ data }) => {
    const admin = await getServiceClient();
    const form = await readForm(admin, data.fileId);
    if (!form) throw problem("That form isn't available any more.", 404);
    if ((await statusOf(admin, form)) !== "open") throw problem("This form isn't taking answers any more.", 403);
    // A field no person can see: whatever fills it in is a bot, told nothing.
    if (data.trap) return { ok: true };
    if (JSON.stringify(data.data).length > 400000) throw problem("That answer is too large to save.", 413);

    const sent = withCalculations(componentsOf(form.snapshot), data.data);
    const asked = visibleComponents(form.snapshot, sent).filter((component) => !isLayout(component));
    const answers = {};
    for (const component of asked) {
      let value = data.data[component.key];
      if (component.type === "file" && !isEmpty(value)) value = await keepRealFiles(admin, form, component, value);
      if (component.type === "signature" && !/^data:image\/png;base64,[\w+/=]+$/.test(String(value || ""))) value = "";
      if (component.type === "calculated" || isEmpty(value)) continue;
      answers[component.key] = value;
    }
    const complete = withCalculations(asked, answers);
    const wrong = Object.entries(answersErrors(asked, complete))[0];
    if (wrong) {
      const question = asked.find((component) => component.key === wrong[0]);
      throw problem(`${question?.label || "A question"}: ${wrong[1]}`, 400);
    }

    const settings = form.snapshot?.settings || {};
    const quiz = settings.quiz?.on ? scoreAnswers(asked, complete) : null;
    const { error } = await admin.from("form_responses").insert({
      form_id: form.id,
      form_title: form.title || "",
      owner_id: ownerOf(form) || null,
      data: complete,
      meta: { ...(data.seconds ? { seconds: Math.round(data.seconds) } : {}), ...(quiz || {}) },
    });
    if (error) throw problem("We couldn't save your answers. Try again.", 500);

    if (settings.notify && ownerOf(form)) {
      const who = asked.find((component) => ["fullname", "email"].includes(component.type));
      const name = who ? formatAnswer(who, complete[who.key]) : "";
      await admin.from("notifications").insert({
        user_id: ownerOf(form),
        created_by_id: ownerOf(form),
        type: "form",
        message: `${name ? `${name} answered` : "New answer to"} “${form.title || "Untitled form"}”`.slice(0, 300),
        link: `/forms/${form.id}/responses`,
      });
    }
    return { ok: true, ...(quiz && settings.quiz.showScore !== false ? { score: quiz.score, max: quiz.max } : {}) };
  });
