import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const Id = z.string().min(1).max(80);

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

    if (!form || form.kind !== "form" || form.created_by_id !== context.user.id) {
      throw Object.assign(new Error("That form isn't yours to read."), { status: 403 });
    }

    const page = await service.entities.FormResponse.filter(
      { form_id: data.fileId },
      { sort: "-created_date", limit: 200 }
    );

    const fields = (form.snapshot?.components || []).map((component, index) => ({
      key: component.key,
      label: String(component.label || "").trim() || `Question ${index + 1}`,
      options: (component.data?.values || []).map((option) => ({ value: option.value, label: option.label })),
    }));

    return {
      fields,
      responses: (page?.items || []).map((row) => ({
        id: row.id,
        created_date: row.created_date,
        data: row.data || {},
      })),
    };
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
      owner_id: form.created_by_id || "",
      data: answers,
    });

    return { ok: true };
  });