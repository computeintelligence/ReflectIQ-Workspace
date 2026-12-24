import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, Loader2 } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import FormRunner from "@/components/office/FormRunner";
import { getPublicForm, submitFormResponse } from "@/lib/office-fns";

export const Route = createFileRoute("/f/$fileId")({
  head: () => ({ meta: [{ title: "Form" }, { name: "robots", content: "noindex" }] }),
  component: PublicFormPage,
});

// The shareable side of a form: anyone with the link answers it, and the answers
// land in the owner's workspace.
function PublicFormPage() {
  const { fileId } = Route.useParams();
  const loadForm = useServerFn(getPublicForm);
  const submit = useServerFn(submitFormResponse);
  const [form, setForm] = useState(undefined);

  useEffect(() => {
    let alive = true;
    loadForm({ data: { fileId } })
      .then((record) => alive && setForm(record))
      .catch(() => alive && setForm(null));
    return () => {
      alive = false;
    };
  }, [fileId, loadForm]);

  return (
    <div className="lavender-wash min-h-[100svh] bg-canvas px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <BrandLogo />

        {form === undefined && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-12 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Opening the form…
          </div>
        )}

        {form === null && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-12 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
            <p className="text-base font-semibold text-ink">This form isn't available</p>
            <p className="text-sm text-ink-muted">It may have been deleted, or the link is wrong.</p>
          </div>
        )}

        {form && (
          <>
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-soft">
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{form.title}</h1>
              {form.description && <p className="mt-1.5 text-sm text-ink-muted">{form.description}</p>}
            </div>
            <FormRunner
              schema={form.schema}
              onSubmit={(answers) => submit({ data: { fileId, data: answers } })}
            />
            <p className="text-center text-[11px] text-ink-muted">Built with ReflectIQ Forms</p>
          </>
        )}
      </div>
    </div>
  );
}