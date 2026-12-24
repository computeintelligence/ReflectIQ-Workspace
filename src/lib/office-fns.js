import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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