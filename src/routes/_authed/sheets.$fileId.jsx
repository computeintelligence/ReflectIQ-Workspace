import { useCallback, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Table2 } from "lucide-react";
import DocWorkspace from "@/components/office/DocWorkspace";
import SheetFile from "@/components/sheet/SheetFile";
import { openSharedSheet, saveSharedSheet } from "@/lib/sheet-share-fns";

export const Route = createFileRoute("/_authed/sheets/$fileId")({
  ssr: false,
  validateSearch: (search) => (typeof search.key === "string" && search.key ? { key: search.key } : {}),
  head: () => ({ meta: [{ title: "Spreadsheet — ReflectIQ Workspace" }] }),
  component: SheetPage,
});

function SheetPage() {
  const { fileId } = Route.useParams();
  const { key } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const openShared = useServerFn(openSharedSheet);
  const saveShared = useServerFn(saveSharedSheet);
  const open = useCallback(() => openShared({ data: { fileId, key } }), [openShared, fileId, key]);
  const store = useCallback(({ title, snapshot }) => saveShared({ data: { fileId, key, ...(title === undefined ? {} : { title }), ...(snapshot ? { snapshot } : {}) } }), [saveShared, fileId, key]);
  const link = useMemo(() => (key ? { open, store } : undefined), [key, open, store]);

  return (
    <DocWorkspace
      fileId={fileId}
      kind="sheet"
      icon={Table2}
      backTo="/sheets"
      link={link}
      emptyTitle="That spreadsheet isn't here"
      emptyText="It may have been deleted, or its owner stopped sharing it."
    >
      {({ file, save }) => <SheetFile key={file.id} file={file} save={save} user={user} />}
    </DocWorkspace>
  );
}
