import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, CalendarClock, Loader2, Lock } from "lucide-react";
import { FILES_BUCKET, supabase } from "@/api/supabaseClient";
import FormRenderer from "@/components/forms/FormRenderer";
import { lookOf } from "@/components/forms/form-schema";
import { createFormUpload, getPublicForm, submitFormResponse } from "@/lib/office-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/f/$fileId")({
  head: () => ({ meta: [{ title: "Form" }, { name: "robots", content: "noindex" }] }),
  component: PublicFormPage,
});

function Notice({ icon: Icon, title, text }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-12 text-center shadow-soft">
      <Icon className="h-8 w-8 text-ink-muted" aria-hidden="true" />
      <h1 className="text-lg font-bold text-ink">{title}</h1>
      <p className="max-w-sm whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{text}</p>
    </div>
  );
}

// The shareable side of a form: anyone with the link answers it, and the answers
// land in the owner's workspace. ?embed=1 drops the page around the form so it
// sits cleanly inside another website.
function PublicFormPage() {
  const { fileId } = Route.useParams();
  const loadForm = useServerFn(getPublicForm);
  const submit = useServerFn(submitFormResponse);
  const startUpload = useServerFn(createFormUpload);
  const [form, setForm] = useState(undefined);
  const [link, setLink] = useState({});

  useEffect(() => {
    let alive = true;
    setLink(Object.fromEntries(new URLSearchParams(window.location.search)));
    loadForm({ data: { fileId } })
      .then((record) => {
        if (!alive) return;
        setForm(record);
        if (record) document.title = record.title;
      })
      .catch(() => alive && setForm(null));
    return () => {
      alive = false;
    };
  }, [fileId, loadForm]);

  const upload = async (component, file) => {
    const { path, token, uri } = await startUpload({ data: { fileId, key: component.key, name: file.name, size: file.size } });
    const { error } = await supabase.storage.from(FILES_BUCKET).uploadToSignedUrl(path, token, file, { contentType: file.type || "application/octet-stream" });
    if (error) throw new Error("We couldn't take that file. Try again.");
    return { uri };
  };

  const look = form ? lookOf(form.schema) : null;
  const embed = link.embed === "1";
  const settings = form?.schema?.settings || {};

  return (
    <div className={cn("min-h-[100svh] bg-canvas", embed ? "p-3" : "px-4 py-8 sm:px-6 sm:py-12")} style={look ? { background: look.backdrop } : undefined}>
      <div className="mx-auto w-full max-w-2xl space-y-5">
        {form === undefined && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-12 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Opening the form…
          </div>
        )}
        {form === null && <Notice icon={AlertCircle} title="This form isn't available" text="It may have been deleted, or the link is wrong." />}
        {form && form.status === "scheduled" && (
          <Notice icon={CalendarClock} title={form.title} text={`This form opens on ${new Date(settings.openAt).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}.`} />
        )}
        {form && !["open", "scheduled"].includes(form.status) && (
          <Notice icon={Lock} title={form.title} text={settings.closedText || "This form isn't taking answers any more."} />
        )}
        {form?.status === "open" && (
          <FormRenderer
            schema={form.schema}
            title={form.title}
            description={form.description}
            prefill={link}
            onUpload={upload}
            onSubmit={(answers, extra) => submit({ data: { fileId, data: answers, ...extra } })}
          />
        )}
        {form && !embed && <p className={cn("text-center text-[12px]", look?.dark ? "text-white/70" : "text-ink-muted")}>Built with ReflectIQ Forms</p>}
      </div>
    </div>
  );
}
