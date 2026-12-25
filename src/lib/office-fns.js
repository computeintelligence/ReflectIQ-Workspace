import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const Id = z.string().min(1).max(80);

// A form belongs to the person who created it; a record migrated in from an
// older workspace can carry the owner on `user_id` instead.
function ownsForm(form, userId) {
  return Boolean(form) && Boolean(userId) && (form.created_by_id === userId || form.user_id === userId);
}

function forbidden() {
  return Object.assign(new Error("That form isn't yours to read."), { status: 403 });
}

// The public side of a form: only what a visitor needs in order to answer it.
// The form itself belongs to its author, so this reads it with the service role
// and returns the title, the description and the fields — never the record.
export const getPublicForm = createServerFn({ method: "GET" })
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const service = (await context.getBackend()).asServiceRole;
    const record = await service.entities.DocFile.get(data.fileId).catch(() => null);

    if (!record || record.kind !== "form" || !record.snapshot) return null;

    return {
      id: record.id,
      title: record.title || "Untitled form",
      description: record.description || "",
      schema: record.snapshot,
    };
  });

// The answers to one of the caller's own forms, read with the service role only
// after the form is shown to belong to them. The questions come back with the
// answers, so the table is headed with what was asked rather than field keys.
export const listFormResponses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const service = (await context.getBackend()).asServiceRole;
    const form = await service.entities.DocFile.get(data.fileId).catch(() => null);

    if (!form || form.kind !== "form" || !ownsForm(form, context.user.id)) throw forbidden();

    const page = await service.entities.FormResponse.filter(
      { form_id: data.fileId },
      { sort: "-created_date", limit: 200 }
    );

    const fields = (form.snapshot?.components || []).map((component, index) => ({
      key: component.key,
      label: String(component.label || "").trim() || `Question ${index + 1}`,
      options: (component.data?.values || []).map((option) => ({ value: option.value, label: option.label })),
    }));

    const responses = (page?.items || []).map((row) => ({
      id: row.id,
      created_date: row.created_date,
      data: row.data || {},
    }));

    return {
      title: form.title || "Untitled form",
      fields,
      responses,
      // How many answers the form has, even when only the newest page is sent.
      total: Number(page?.total) || responses.length,
    };
  });

// How many answers a form of the caller's own has collected, so the builder can
// show the count on its Responses button without loading the rows.
export const countFormResponses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileId: Id }))
  .handler(async ({ data, context }) => {
    const service = (await context.getBackend()).asServiceRole;
    const form = await service.entities.DocFile.get(data.fileId).catch(() => null);

    if (!form || form.kind !== "form" || !ownsForm(form, context.user.id)) throw forbidden();

    const responses = service.entities.FormResponse;
    const count =
      typeof responses.count === "function"
        ? await responses.count({ form_id: data.fileId })
        : (await responses.filter({ form_id: data.fileId }, { limit: 1 }))?.total || 0;

    return { count: Number(count) || 0 };
  });

// A stranger's answers. The form owner is recorded on the response so the
// owner — and nobody else — can read it afterwards.
export const submitFormResponse = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fileId: Id,
      data: z.record(z.string(), z.any()),
    })
  )
  .handler(async ({ data, context }) => {
    const service = (await context.getBackend()).asServiceRole;
    const form = await service.entities.DocFile.get(data.fileId).catch(() => null);

    if (!form || form.kind !== "form") {
      throw Object.assign(new Error("That form isn't available any more."), { status: 404 });
    }

    const answers = data.data || {};
    if (JSON.stringify(answers).length > 60000) {
      throw Object.assign(new Error("That answer is too large to save."), { status: 413 });
    }

    await service.entities.FormResponse.create({
      form_id: form.id,
      form_title: form.title || "",
      owner_id: form.created_by_id || form.user_id || "",
      data: answers,
    });

    return { ok: true };
  });