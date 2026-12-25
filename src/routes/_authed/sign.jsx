import { createFileRoute, redirect } from "@tanstack/react-router";
import PdfLibrary from "@/components/pdf/PdfLibrary";

export const Route = createFileRoute("/_authed/sign")({
  ssr: false,
  validateSearch: (search) => ({ file: typeof search.file === "string" ? search.file : undefined }),
  // Links made before the editor had its own address.
  beforeLoad: ({ search }) => {
    if (search.file) throw redirect({ to: "/sign/$fileId", params: { fileId: search.file }, replace: true });
  },
  head: () => ({ meta: [{ title: "Edit, fill & sign PDFs — ReflectIQ Workspace" }] }),
  component: PdfLibrary,
});
