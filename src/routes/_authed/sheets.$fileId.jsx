import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Table2 } from "lucide-react";
import DocTitle from "@/components/office/DocTitle";
import DocWorkspace from "@/components/office/DocWorkspace";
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
        <SheetEditor
          key={file.id}
          file={file}
          title={file.title}
          onSnapshot={save}
          header={(
            <div className="flex min-w-0 items-center gap-1 max-lg:flex-1">
              <Link to="/sheets" aria-label="Back to spreadsheets" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#4b5262] hover:bg-[#f1f3f7]">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <DocTitle value={file.title} onSave={(title) => save({ title })} className="h-8 w-[220px] min-w-0 rounded-md border-transparent bg-transparent px-2 text-[13px] font-semibold text-[#1f2430] hover:border-[#d4d4d4] max-lg:w-full" />
            </div>
          )}
        />
      )}
    </DocWorkspace>
  );
}
