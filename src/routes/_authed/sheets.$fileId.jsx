import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Table2 } from "lucide-react";
import DocWorkspace from "@/components/office/DocWorkspace";
import DocTitle from "@/components/office/DocTitle";
import SheetEditor from "@/components/office/SheetEditor";

export const Route = createFileRoute("/_authed/sheets/$fileId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Spreadsheet — ReflectIQ Workspace" }] }),
  component: SheetPage,
});

function SheetPage() {
  const { fileId } = Route.useParams();

  return (
    <DocWorkspace
      fileId={fileId}
      kind="sheet"
      icon={Table2}
      backTo="/sheets"
      emptyTitle="That spreadsheet isn't here"
      emptyText="It may have been deleted, or it belongs to another workspace."
    >
      {({ file, save }) => (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Link
              to="/sheets"
              aria-label="Back to spreadsheets"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-muted hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <DocTitle value={file.title} onSave={(title) => save({ title })} />
          </div>
          <SheetEditor file={file} onSnapshot={(snapshot) => save({ snapshot })} />
        </div>
      )}
    </DocWorkspace>
  );
}