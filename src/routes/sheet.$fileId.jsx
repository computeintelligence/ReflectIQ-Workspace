import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import LoadingState from "@/components/LoadingState";
import { calculate } from "@/lib/sheet/engine";
import { sheetHtml } from "@/lib/sheet/files";
import { autoHeights } from "@/lib/sheet/geometry";
import { normalizeSheetDoc } from "@/lib/sheet/model";
import { getPublicSheet } from "@/lib/sheet-share-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sheet/$fileId")({
  // Text is measured in the browser to lay the cells out.
  ssr: false,
  loader: ({ params }) => getPublicSheet({ data: { fileId: params.fileId } }),
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.title || "Spreadsheet" }, { name: "robots", content: "noindex" }] }),
  pendingComponent: () => <div className="p-10"><LoadingState rows={3} label="Opening the spreadsheet" /></div>,
  errorComponent: () => <Gone text="We couldn't open this spreadsheet. Check the link and reload the page." />,
  component: PublicSheet,
});

const Gone = ({ text }) => <main className="flex h-dvh items-center justify-center bg-[#f1f1f1] p-6 text-center text-[#262626]"><p className="max-w-sm text-lg">{text}</p></main>;

// What a "view" link opens: the values on the visible sheets, and nothing else.
function PublicSheet() {
  const found = Route.useLoaderData();
  const [at, setAt] = useState(0);
  const page = useMemo(() => {
    if (!found?.snapshot.sheets.length) return "";
    const doc = normalizeSheetDoc(found.snapshot);
    const calc = calculate(doc);
    const sheet = { ...doc.sheets[at], print: { scale: 100, lines: doc.sheets[at].gridlines !== false, size: "Tabloid" }, breaks: undefined };
    const whole = calculate({ ...doc, sheets: doc.sheets.map((item, i) => (i === at ? sheet : item)) });
    return sheetHtml(whole, at, { title: found.title, heights: autoHeights(sheet, calc, at), single: true }).replace("<style>", "<style>body{padding:16px!important}");
  }, [found, at]);
  if (!found) return <Gone text="This spreadsheet isn't shared, or the link is no longer active." />;
  return (
    <main className="flex h-dvh flex-col bg-[#f1f1f1] text-[#262626]">
      <header className="shrink-0 px-4 py-3"><h1 className="truncate text-[16px] font-semibold">{found.title}</h1></header>
      <iframe title={found.snapshot.sheets[at]?.name || "Sheet"} sandbox="allow-popups" srcDoc={page} className="min-h-0 w-full flex-1 border-y border-[#d4d4d4] bg-white" />
      <nav aria-label="Sheets" className="flex h-11 shrink-0 overflow-x-auto bg-white px-2">{found.snapshot.sheets.map((sheet, i) => <button key={sheet.id} type="button" aria-current={i === at ? "page" : undefined} onClick={() => setAt(i)} className={cn("shrink-0 border-t-[3px] px-4 text-[13px]", i === at ? "border-[#217346] font-semibold" : "border-transparent")}>{sheet.name}</button>)}</nav>
    </main>
  );
}
