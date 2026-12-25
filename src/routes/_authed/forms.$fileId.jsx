import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ClipboardList, ExternalLink, Inbox } from "lucide-react";
import { toast } from "sonner";
import DocWorkspace from "@/components/office/DocWorkspace";
import DocTitle from "@/components/office/DocTitle";
import FormStudio from "@/components/office/FormStudio";
import { countFormResponses } from "@/lib/office-fns";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/forms/$fileId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Form builder — ReflectIQ Workspace" }] }),
  component: FormPage,
});

function FormPage() {
  const { fileId } = Route.useParams();
  const [shareUrl, setShareUrl] = useState("");
  const countResponses = useServerFn(countFormResponses);
  const [responseCount, setResponseCount] = useState(null);

  useEffect(() => {
    setShareUrl(`${window.location.origin}/f/${fileId}`);
  }, [fileId]);

  // How many answers the form has collected, shown on the Responses button.
  useEffect(() => {
    let alive = true;
    setResponseCount(null);
    countResponses({ data: { fileId } })
      .then((result) => {
        if (alive) setResponseCount(Number(result?.count) || 0);
      })
      .catch(() => {
        if (alive) setResponseCount(null);
      });
    return () => {
      alive = false;
    };
  }, [fileId, countResponses]);

  return (
    <DocWorkspace
      fileId={fileId}
      kind="form"
      icon={ClipboardList}
      backTo="/forms"
      emptyTitle="That form isn't here"
      emptyText="It may have been deleted, or it belongs to another workspace."
    >
      {({ file, save }) => {
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/forms"
                aria-label="Back to forms"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <DocTitle value={file.title} onSave={(title) => save({ title })} />
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrl);
                    toast.success("Share link copied");
                  }}
                  className="h-10 rounded-xl border-line text-xs font-semibold"
                >
                  Copy share link
                </Button>
                <Button asChild variant="outline" className="h-10 rounded-xl border-line text-xs font-semibold">
                  <a href={shareUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </a>
                </Button>
                <Button asChild className="btn-brand h-10 rounded-xl px-4 text-xs font-semibold">
                  <Link to="/forms/$fileId/responses" params={{ fileId }}>
                    <Inbox className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    {responseCount === null ? "Responses" : `Responses · ${responseCount}`}
                  </Link>
                </Button>
              </div>
            </div>

            <FormStudio file={file} save={save} />
          </div>
        );
      }}
    </DocWorkspace>
  );
}