import { createFileRoute } from "@tanstack/react-router";
import PdfEditor from "@/components/pdf/PdfEditor";

export const Route = createFileRoute("/_studio/sign/$fileId")({
  ssr: false,
  head: () => ({ meta: [{ title: "PDF editor — ReflectIQ Workspace" }] }),
  component: PdfEditorPage,
});

function PdfEditorPage() {
  const { fileId } = Route.useParams();
  return <PdfEditor key={fileId} fileId={fileId} />;
}
