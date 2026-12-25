import { createFileRoute } from "@tanstack/react-router";
import { Table2 } from "lucide-react";
import DocGrid from "@/components/office/DocGrid";

export const Route = createFileRoute("/_authed/sheets/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Spreadsheets — ReflectIQ Workspace" }] }),
  component: SheetsPage,
});

function SheetsPage() {
  return (
    <DocGrid
      kind="sheet"
      title="Spreadsheets"
      subtitle="Grids, formulas and formatting — powered by Univer. Every sheet saves itself into Storage."
      createLabel="New spreadsheet"
      icon={Table2}
    />
  );
}