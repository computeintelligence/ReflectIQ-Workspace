import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList } from "lucide-react";
import DocWorkspace from "@/components/office/DocWorkspace";
import FormStudio from "@/components/office/FormStudio";
import { countFormResponses } from "@/lib/office-fns";

export const Route = createFileRoute("/_authed/forms/$fileId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Form builder — ReflectIQ Workspace" }] }),
  component: FormPage,
});

function FormPage() {
  const { fileId } = Route.useParams();
  const countResponses = useServerFn(countFormResponses);
  const [responseCount, setResponseCount] = useState(null);

  // How many answers the form has collected, shown on the Responses button.
  useEffect(() => {
    let alive = true;
    setResponseCount(null);
    countResponses({ data: { fileId } })
      .then((result) => alive && setResponseCount(Number(result?.count) || 0))
      .catch(() => {});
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
      {({ file, save }) => (
        <FormStudio key={file.id} file={file} save={save} shareUrl={`${window.location.origin}/f/${fileId}`} responseCount={responseCount} />
      )}
    </DocWorkspace>
  );
}
