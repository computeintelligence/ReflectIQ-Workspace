import { createFileRoute } from "@tanstack/react-router";
import PdfWorkspace from "@/components/office/PdfWorkspace";

export const Route = createFileRoute("/_authed/sign")({
  ssr: false,
  validateSearch: (search) => ({
    file: typeof search.file === "string" ? search.file : undefined,
  }),
  head: () => ({ meta: [{ title: "Fill & Sign — ReflectIQ Workspace" }] }),
  component: SignPage,
});

function SignPage() {
  const { file } = Route.useSearch();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Fill &amp; Sign</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Upload a PDF, fill in its fields, add your signature, then download the finished document.
        </p>
      </div>
      <PdfWorkspace initialId={file} />
    </div>
  );
}