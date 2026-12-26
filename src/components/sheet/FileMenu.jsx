import { ArrowLeft, FileDown, FilePlus2, FolderOpen, History, Info, Lock, Printer, Settings, UsersRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { REGIONS } from "@/lib/sheet/format";
import { cn } from "@/lib/utils";

const status = { saving: "Saving…", error: "Not saved yet", saved: "All changes are saved", held: "Changes wait until you press Save" };

// What the File tab opens: everything about the file rather than its cells.
export default function FileMenu({ x, wb, title, name, onClose, onWorkspace, onExcel, onCsv, onPdf, onNew }) {
  const [page, setPage] = useState("download");
  const box = useRef(null);
  useEffect(() => { box.current?.focus(); }, []);
  const go = (work) => () => { onClose(); work(); };
  const menu = [["download", "Download as…", FileDown], ["print", "Print", Printer, go(() => x.run("panel", "print"))], ["encrypt", "Protect", Lock, go(() => x.run("panel", "encrypt"))], null, ["open", "Open…", FolderOpen, go(x.openFile)], ["new", "Create new…", FilePlus2, go(onNew)], null, ["info", "File info…", Info], ["share", "Access rights…", UsersRound, go(() => x.run("panel", "share"))], ["versions", "Version history", History, go(() => x.run("panel", "versions"))], ["settings", "Advanced settings…", Settings]];
  const card = "flex w-full items-center gap-3 rounded-lg border border-[#d9d9d9] bg-white p-3 text-left hover:border-[#217346]";
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-label="File" onKeyDown={(event) => { if (event.key === "Escape") onClose(); }} className="absolute inset-0 z-50 flex bg-white text-[13.5px] text-[#262626] outline-none max-md:flex-col">
      <nav className="w-[230px] shrink-0 overflow-y-auto border-r border-[#d9d9d9] bg-[#f1f1f1] py-2 max-md:w-full max-md:border-b max-md:border-r-0">
        <div className="flex items-center gap-1 pb-1.5">
          <button type="button" onClick={onWorkspace} className="flex h-10 flex-1 items-center gap-3 px-5 text-left hover:bg-[#e0e0e0]"><ArrowLeft className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />Back to workspace</button>
          <button type="button" onClick={onClose} aria-label="Close menu" title="Close menu" className="mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded hover:bg-[#e0e0e0]"><X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" /></button>
        </div>
        {menu.map((item, i) => { if (!item) return <hr key={`h${i}`} className="mx-4 my-1.5 border-[#d4d4d4]" />; const [id, label, Icon, does] = item; return <button key={id} type="button" aria-current={page === id ? "page" : undefined} onClick={does || (() => setPage(id))} className={cn("flex h-10 w-full items-center gap-3 px-5 text-left hover:bg-[#e0e0e0]", page === id && "bg-[#d4e5da] font-semibold")}><Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />{label}</button>; })}
      </nav>
      <section className="min-h-0 min-w-0 flex-1 overflow-y-auto p-6 md:p-10">
        <div className="mb-6 max-w-xl">{name}<p className="mt-1 px-2 text-[12px] text-[#5b6475]" role="status">{status[wb.status]}</p></div>
        {page === "download" && <div className="grid max-w-xl gap-2.5 sm:grid-cols-2">{[["XLSX", "Excel workbook, all sheets", go(onExcel)], ["CSV", "The open sheet's values", go(onCsv)], ["PDF", "Choose “Save as PDF” when the print window opens", go(onPdf)]].map(([kind, about, does]) => <button key={kind} type="button" onClick={does} className={card}><b className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-[#217346] text-[11px] text-white">{kind}</b><span>{about}</span></button>)}</div>}
        {page === "info" && <dl className="grid max-w-md grid-cols-[130px_1fr] gap-y-3">{[["Title", title || "Untitled"], ["Sheets", wb.doc.sheets.length], ["Owner", x.shared ? "Shared with you" : x.me.name], ["Encrypted", x.sealed ? "Yes" : "No"]].map(([key, value]) => [<dt key={key} className="text-[#5b6475]">{key}</dt>, <dd key={`${key}v`} className="break-words">{value}</dd>])}</dl>}
        {page === "settings" && <div className="max-w-md space-y-4"><label className="block">Dates and currency<select value={wb.doc.region} onChange={(event) => x.run("region", event.target.value)} className="mt-1 h-9 w-full rounded border border-[#d4d4d4] bg-white px-2">{REGIONS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="block">Calculation<select value={wb.doc.manual ? "manual" : "auto"} onChange={(event) => x.run("manual", event.target.value === "manual")} className="mt-1 h-9 w-full rounded border border-[#d4d4d4] bg-white px-2"><option value="auto">Automatic</option><option value="manual">Manual, when F9 is pressed</option></select></label></div>}
      </section>
    </div>
  );
}
