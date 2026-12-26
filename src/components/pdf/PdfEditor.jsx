import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft, Check, CloudOff, Download, FileImage, FileLock2, FilePlus2, FileText, Hash, History, Loader2, Lock, Minus, PanelLeft, Plus, Printer, Redo2, Save, Search, Undo2,
} from "lucide-react";
import { toast } from "sonner";
import ContextBar from "@/components/pdf/ContextBar";
import FindPanel from "@/components/pdf/FindPanel";
import PageView from "@/components/pdf/PageView";
import PagesPanel from "@/components/pdf/PagesPanel";
import SignatureDialog from "@/components/pdf/SignatureDialog";
import StampPagesDialog from "@/components/pdf/StampPagesDialog";
import usePdf from "@/components/pdf/usePdf";
import { FILLABLE, TOOL_GROUPS } from "@/components/pdf/tools";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { useAuth } from "@/lib/AuthContext";
import { addPdf, downloadBlob, originalPdf } from "@/lib/pdf/files";
import { strokes } from "@/lib/pdf/shapes";
import { dataBytes, pictureBytes } from "@/lib/pdf/signatures";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const ICON = "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-35 aria-pressed:bg-brand-violet/10 aria-pressed:text-brand-violet";
const START_LOOK = { family: "sans", size: 12, bold: false, italic: false, color: "#111827", width: 2, fill: "", marker: "#FFE45C", dash: false, opacity: 1 };
const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

function Saving({ state, onRetry }) {
  if (state === "failed") return <button type="button" onClick={onRetry} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-destructive"><CloudOff className="h-4 w-4" aria-hidden="true" />Not saved. Retry</button>;
  const done = state === "saved";
  return <span role="status" className="hidden shrink-0 items-center gap-1 text-[12.5px] text-ink-muted sm:inline-flex">{done ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Loader2 className={cn("h-4 w-4", state === "saving" && "animate-spin")} aria-hidden="true" />}{done ? "Saved" : state === "saving" ? "Saving" : "Editing"}</span>;
}

function Unlock({ onOpen }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <form onSubmit={(event) => { event.preventDefault(); setError(""); onOpen(password).catch(() => setError("That password doesn't open this PDF.")); }} className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 text-center shadow-soft">
      <Lock className="mx-auto h-8 w-8 text-brand-violet" aria-hidden="true" />
      <h1 className="mt-3 text-lg font-bold text-ink">This PDF is locked</h1>
      <p className="mt-1 text-[13.5px] text-ink-muted">Enter its password to edit it. Saved changes are stored without the password.</p>
      <input type="password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} aria-label="PDF password" autoComplete="off" className="mt-4 h-11 w-full rounded-xl border border-line bg-canvas px-3 text-ink outline-none focus:border-brand-violet/50" />
      {error && <p role="alert" className="mt-2 text-[13px] text-destructive">{error}</p>}
      <Button type="submit" disabled={!password} className="btn-brand mt-3 h-11 w-full rounded-full">Open</Button>
    </form>
  );
}

export default function PdfEditor({ fileId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { record, doc, state, error, version, saving, run, save, open, rename } = usePdf(fileId);
  const [tool, setTool] = useState("select");
  const [look, setLook] = useState(START_LOOK);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [stampImage, setStampImage] = useState(null);
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [side, setSide] = useState("pages");
  const [narrow, setNarrow] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [signing, setSigning] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [stamping, setStamping] = useState(false);
  const scroller = useRef(null);
  const picture = useRef(null);
  const draftRef = useRef(null);
  draftRef.current = draft;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sizes = useMemo(() => (doc?.doc ? doc.sizes() : []), [doc, version.all]);
  const stampOf = (index) => `${version.all}-${version.pages[index] || 0}`;

  useEffect(() => {
    const query = window.matchMedia("(max-width: 899px)");
    const read = () => setNarrow(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);

  const fit = useCallback(() => {
    if (!scroller.current || !sizes.length) return;
    setZoom(clamp((scroller.current.clientWidth - (window.innerWidth < 640 ? 24 : 72)) / Math.max(...sizes.map((size) => size.width)), 0.3, 1.6));
  }, [sizes]);
  // The page follows the window's width until someone zooms by hand.
  const byHand = useRef(false);
  const zoomBy = (times) => {
    byHand.current = true;
    setZoom((now) => clamp(now * times, 0.25, 4));
  };
  useEffect(() => {
    if (state !== "ready" || !scroller.current) return undefined;
    const watcher = new ResizeObserver(() => byHand.current || fit());
    watcher.observe(scroller.current);
    return () => watcher.disconnect();
  }, [state, fit]);

  /* ---------------------------------------------------------- Text drafts */

  const commitDraft = useCallback(() => {
    const now = draftRef.current;
    if (!now) return;
    draftRef.current = null;
    setDraft(null);
    if (now.isNew) {
      if (now.text.trim()) run((file) => file.addText(now.page, { x: now.x, y: now.baseline - now.style.size * 0.8, text: now.text, ...now.style }), now.page);
      return;
    }
    const style = Object.fromEntries(Object.entries(now.style).filter(([name, value]) => value !== now.before[name]));
    if (now.text === now.original && !Object.keys(style).length) return;
    run((file) => file.setText(now.page, now.id, now.text, style), now.page).then((result) => {
      if (result?.covered) toast("This page uses effects we can't rewrite, so the old words were covered, not removed. Use Redact if they must be gone.");
      else if (result?.method === "replaced" && !Object.keys(style).length) toast("The PDF's own font doesn't include all of those letters, so this line now uses the closest standard font.");
    });
  }, [run]);

  const editDraft = useCallback((page, item) => {
    if (typeof page === "object") {
      setDraft((now) => now && { ...now, ...page });
      return;
    }
    const style = { family: item.font.family, size: item.size, bold: item.font.bold, italic: item.font.italic, color: item.color };
    setSelected(null);
    setDraft({ page, id: item.id, x: item.x, baseline: item.baseline, width: item.box.w, text: item.text, original: item.text, style, before: style });
  }, []);

  const pick = (next) => {
    commitDraft();
    setSelected(null);
    if (next === "sign") {
      setSigning(true);
      return;
    }
    if (next === "image") {
      picture.current.click();
      return;
    }
    setTool(next);
  };

  /* ------------------------------------------------------- On the page */

  const placeAt = useCallback(async (page, [x, y]) => {
    if (tool === "text") {
      if (draftRef.current) {
        commitDraft();
        return;
      }
      const { family, size, bold, italic, color } = look;
      setDraft({ page, id: "new", isNew: true, x, baseline: y + size * 0.35, text: "", style: { family, size, bold, italic, color } });
      return;
    }
    if (tool === "image" || tool === "sign") {
      if (!stampImage) return;
      const size = sizes[page];
      const width = tool === "sign" ? Math.min(170, size.width * 0.35, 80 * stampImage.ratio) : Math.min(size.width * 0.45, stampImage.ratio * size.height * 0.45);
      const box = { w: width, h: width / stampImage.ratio };
      box.x = clamp(x - box.w / 2, 0, size.width - box.w);
      box.y = clamp(y - box.h / 2, 0, size.height - box.h);
      setTool("select");
      const id = await run((file) => file.addImage(page, stampImage.bytes, stampImage.type, box), page);
      if (id) setSelected({ page, id });
      return;
    }
    if (tool === "date" || tool === "name" || tool === "initials") {
      const { family, size, bold, italic, color } = look;
      const full = (user?.full_name || "").trim();
      const text = tool === "date"
        ? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
        : tool === "name" ? full : full.split(/\s+/).map((part) => part.charAt(0).toUpperCase()).join("");
      if (!text) {
        toast.error("Add your name in your profile first, or use the Text tool.");
        return;
      }
      run((file) => file.addText(page, { x, y: y - size * 0.5, text, family, size, bold, italic, color }), page);
      return;
    }
    const r = 5;
    const marks = {
      check: { type: "lines", points: [[[x - r, y], [x - r * 0.3, y + r * 0.8], [x + r, y - r * 0.9]]], stroke: look.color, width: 2 },
      cross: { type: "lines", points: [[[x - r * 0.8, y - r * 0.8], [x + r * 0.8, y + r * 0.8]], [[x + r * 0.8, y - r * 0.8], [x - r * 0.8, y + r * 0.8]]], stroke: look.color, width: 2 },
      dot: { type: "ellipse", box: { x: x - 3.5, y: y - 3.5, w: 7, h: 7 }, fill: look.color },
    };
    if (marks[tool]) run((file) => file.addShape(page, marks[tool]), page);
  }, [tool, look, stampImage, sizes, run, commitDraft, user?.full_name]);

  const drawAt = useCallback((page, kind, { points, start, end, box }) => {
    const line = { stroke: look.color, width: look.width, dash: look.dash, opacity: look.opacity };
    if (kind === "redact") {
      run((file) => file.redact(page, box), page);
      return;
    }
    let shape;
    if (kind === "highlight") shape = { type: "rect", box, fill: look.marker, multiply: true };
    else if (kind === "whiteout") shape = { type: "rect", box, fill: "#FFFFFF" };
    else if (kind === "underline" || kind === "strike") {
      const y = box.y + box.h * (kind === "underline" ? 1 : 0.5);
      shape = { type: "lines", points: [[[box.x, y], [box.x + box.w, y]]], stroke: look.color, width: 1.2 };
    } else if (kind === "pen") shape = { type: "lines", points: [points], ...line };
    else if (kind === "rect" || kind === "ellipse") shape = { type: kind, box, fill: look.fill || undefined, ...line };
    else shape = { type: "lines", points: strokes(kind, { start, end, box }, look.width), fill: FILLABLE.includes(kind) ? look.fill || undefined : undefined, ...line };
    run((file) => file.addShape(page, shape), page);
  }, [look, run]);

  const moveItem = useCallback((page, item, box) => {
    run((file) => file.place(page, item.id, box), page).then((id) => id && item.kind !== "text" && setSelected({ page, id }));
  }, [run]);
  const fillField = useCallback((page, field, value) => run((file) => file.setField(page, field.index, value), page), [run]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chosen = useMemo(() => (selected && doc?.doc ? doc.find(selected.page, selected.id) : null), [selected, doc, version]);

  const removeChosen = useCallback(() => {
    const target = draftRef.current && !draftRef.current.isNew ? draftRef.current : selected;
    if (!target) return;
    draftRef.current = null;
    setDraft(null);
    setSelected(null);
    run((file) => file.remove(target.page, target.id), target.page);
  }, [selected, run]);

  const choosePicture = async (file, take) => {
    if (!file) return;
    try {
      take(await pictureBytes(file));
    } catch (problem) {
      toast.error(problem.message);
    }
  };

  /* ------------------------------------------------- Pages, find, files */

  const goTo = useCallback((page, box) => {
    const target = scroller.current?.querySelector(`[data-page="${page + 1}"]`);
    if (!target) return;
    const top = target.getBoundingClientRect().top - scroller.current.getBoundingClientRect().top + scroller.current.scrollTop;
    scroller.current.scrollTo({ top: top - 20 + (box ? Math.max(box.y * zoom - 160, 0) : 0), behavior: "smooth" });
  }, [zoom]);

  const pageAction = async (kind, page, extra) => {
    commitDraft();
    setSelected(null);
    if (kind === "extract") {
      try {
        const copy = await run((file) => file.extract([page]));
        const made = await addPdf(copy, `${record.title} page ${page + 1}`);
        toast.success("Saved as its own PDF", { action: { label: "Open", onClick: () => navigate({ to: "/sign/$fileId", params: { fileId: made.id } }) } });
      } catch {
        toast.error("We couldn't save that page.");
      }
      return;
    }
    if (kind === "merge") {
      if (!extra) return;
      const bytes = new Uint8Array(await extra.arrayBuffer());
      const added = await run((file) => file.insertPdf(bytes, page + 1));
      if (added) toast.success(`Added ${added} ${added === 1 ? "page" : "pages"}`);
      return;
    }
    await run((file) => ({
      rotate: () => file.rotatePage(page),
      duplicate: () => file.duplicatePage(page),
      delete: () => file.deletePage(page),
      blank: () => file.addPage(page + 1),
      move: () => file.movePage(page, extra),
    })[kind]());
    if (kind === "delete") toast("Page deleted", { action: { label: "Undo", onClick: () => step("undo") } });
  };

  const step = useCallback((way) => {
    if (draftRef.current) {
      draftRef.current = null;
      setDraft(null);
      return;
    }
    setSelected(null);
    run((file) => file[way]());
  }, [run]);

  const name = `${(record?.title || "document").replace(/[\\/:*?"<>|]/g, " ").replace(/\.pdf$/i, "")}`;
  const asBlob = (bytes) => new Blob([bytes], { type: "application/pdf" });
  const download = async (kind) => {
    commitDraft();
    if (kind === "png") {
      const drawn = await run((file) => file.render(current, 2.5));
      if (!drawn) return;
      const canvas = document.createElement("canvas");
      canvas.width = drawn.width;
      canvas.height = drawn.height;
      canvas.getContext("2d").putImageData(new ImageData(drawn.data, drawn.width, drawn.height), 0, 0);
      canvas.toBlob((blob) => downloadBlob(blob, `${name} page ${current + 1}.png`));
      return;
    }
    const bytes = await run((file) => (kind === "final" ? file.flattened() : file.save()));
    if (!bytes) return;
    if (kind === "copy") {
      try {
        const made = await addPdf(bytes, `${name} (copy)`);
        toast.success("Copy saved", { action: { label: "Open", onClick: () => navigate({ to: "/sign/$fileId", params: { fileId: made.id } }) } });
      } catch {
        toast.error("We couldn't save the copy.");
      }
    } else if (kind === "print") {
      const url = URL.createObjectURL(asBlob(bytes));
      const page = document.createElement("iframe");
      page.style.cssText = "position:fixed;width:0;height:0;border:0";
      page.src = url;
      page.onload = () => page.contentWindow.print();
      document.body.append(page);
      setTimeout(() => { page.remove(); URL.revokeObjectURL(url); }, 120000);
    } else downloadBlob(asBlob(bytes), `${name}${kind === "final" ? " (final)" : ""}.pdf`);
  };

  const restoreOriginal = async () => {
    setRestoring(false);
    try {
      const bytes = await originalPdf(record);
      await run((file) => file.restore(bytes));
      toast.success("Back to the original. Undo brings your changes back.");
    } catch (problem) {
      toast.error(problem?.message || "We couldn't open the original.");
    }
  };

  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(input|textarea|select)$/i.test(event.target.tagName);
      const command = event.metaKey || event.ctrlKey;
      const letter = event.key.toLowerCase();
      if (command && letter === "s") {
        event.preventDefault();
        commitDraft();
        run(() => {}, 0).then(save);
      } else if (command && letter === "f") {
        event.preventDefault();
        setSide("find");
        if (window.innerWidth < 900) setSheet(true);
      } else if (typing) return;
      else if (command && (letter === "z" || letter === "y")) {
        event.preventDefault();
        step(letter === "y" || event.shiftKey ? "redo" : "undo");
      } else if (event.key === "Escape") {
        setSelected(null);
        setTool("select");
      } else if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault();
        removeChosen();
      } else if (event.key.startsWith("Arrow") && chosen && !chosen.nested) {
        event.preventDefault();
        const by = event.shiftKey ? 10 : 1;
        const [dx, dy] = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[event.key];
        moveItem(selected.page, chosen, { ...chosen.box, x: chosen.box.x + dx, y: chosen.box.y + dy });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, chosen, commitDraft, removeChosen, moveItem, step, run, save]);

  useReflectIQStudio({
    studio: "pdf",
    label: "this PDF",
    getContext: () => {
      if (!doc?.doc) return "No PDF is open.";
      let words = "";
      for (let index = 0; index < doc.count && words.length < 6000; index += 1) words += `\n[Page ${index + 1}]\n${doc.text(index)}`;
      return `PDF "${record?.title}", ${doc.count} pages, open in the PDF editor.${words.slice(0, 6000)}`;
    },
  });

  if (state !== "ready") {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-canvas p-6">
        {state === "loading" && <p role="status" className="flex items-center gap-2 text-[14px] text-ink-muted"><Loader2 className="h-5 w-5 animate-spin text-brand-violet" aria-hidden="true" />Opening your PDF…</p>}
        {state === "locked" && <Unlock onOpen={open} />}
        {state === "failed" && (
          <div className="max-w-sm text-center">
            <FileText className="mx-auto h-9 w-9 text-ink-muted" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-bold text-ink">We couldn't open that PDF</h1>
            <p className="mt-1 text-[13.5px] text-ink-muted">{error}</p>
            <Button asChild className="btn-brand mt-4 h-11 rounded-full px-5"><Link to="/sign">Back to PDFs</Link></Button>
          </div>
        )}
      </div>
    );
  }

  const panel = side === "find"
    ? <FindPanel doc={doc} stamp={version} onClose={() => { setSide("pages"); setSheet(false); }} onGo={(item) => goTo(item.page, item.box)} onReplace={(find, swap, matchCase) => run((file) => file.replaceAll(find, swap, { matchCase }))} />
    : <PagesPanel doc={doc} sizes={sizes} version={version} current={current} onGo={(page) => { goTo(page); setSheet(false); }} onAct={pageAction} />;
  const toggle = (next) => {
    if (narrow) setSheet(!(sheet && side === next));
    setSide(!narrow && side === next ? "" : next);
  };

  return (
    <div className="flex h-[100svh] flex-col bg-canvas">
      <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line bg-surface px-3">
        <Link to="/sign" aria-label="Back to PDFs" className={ICON}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Link>
        <input key={record.title} defaultValue={record.title} onBlur={(event) => event.target.value !== record.title && rename(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} aria-label="PDF name" className="h-9 min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 text-[15px] font-bold text-ink outline-none hover:bg-canvas focus:bg-canvas sm:max-w-[300px]" />
        <Saving state={saving} onRetry={save} />
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => step("undo")} disabled={!doc.past.length && !draft} aria-label="Undo" title="Undo" className={ICON}><Undo2 className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => step("redo")} disabled={!doc.future.length} aria-label="Redo" title="Redo" className={ICON}><Redo2 className="h-4 w-4" aria-hidden="true" /></button>
          <ReflectIQButton className="hidden md:inline-flex" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button className="btn-brand h-9 rounded-full px-3 text-[13px]"><Download className="h-4 w-4 sm:mr-1.5" aria-hidden="true" /><span className="hidden sm:inline">Download</span></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-xl">
              <DropdownMenuItem onSelect={() => download("pdf")}><FileText className="mr-2 h-4 w-4" />PDF</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("final")}><FileLock2 className="mr-2 h-4 w-4" />Final PDF, fields locked in</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("png")}><FileImage className="mr-2 h-4 w-4" />This page as a picture</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("print")}><Printer className="mr-2 h-4 w-4" />Print</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => { commitDraft(); run(() => {}, current).then(save); }}><Save className="mr-2 h-4 w-4" />Save now</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("copy")}><FilePlus2 className="mr-2 h-4 w-4" />Save as a copy</DropdownMenuItem>
              {record.snapshot?.original_uri && <DropdownMenuItem onSelect={() => setRestoring(true)}><History className="mr-2 h-4 w-4" />Go back to the original</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex shrink-0 items-center gap-1 border-b border-line bg-surface px-3 py-1.5 max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:flex-wrap">
        <button type="button" onClick={() => toggle("pages")} aria-pressed={narrow ? sheet && side === "pages" : side === "pages"} aria-label="Pages" title="Pages" className={ICON}><PanelLeft className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" onClick={() => toggle("find")} aria-pressed={narrow ? sheet && side === "find" : side === "find"} aria-label="Find and replace" title="Find and replace (Ctrl F)" className={ICON}><Search className="h-4 w-4" aria-hidden="true" /></button>
        {TOOL_GROUPS.map((group) => (
          <div key={group[0].id} role="group" className="flex items-center border-l border-line pl-1 sm:flex-wrap">
            {group.map(({ id, label, icon: Icon, hint }) => (
              <button key={id} type="button" onClick={() => pick(id)} aria-pressed={tool === id} title={hint} className="flex h-12 min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink aria-pressed:bg-brand-violet/10 aria-pressed:text-brand-violet">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        ))}
        <div className="flex items-center border-l border-line pl-1">
          <button type="button" onClick={() => { commitDraft(); setSelected(null); setStamping(true); }} title="Page numbers, header, footer or watermark on every page" className="flex h-12 min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"><Hash className="h-[18px] w-[18px]" aria-hidden="true" />All pages</button>
        </div>
        <input ref={picture} type="file" accept="image/*" aria-label="Choose a picture" onChange={(event) => { choosePicture(event.target.files?.[0], (made) => { setStampImage(made); setTool("image"); }); event.target.value = ""; }} className="hidden" />
      </div>

      <ContextBar
        tool={tool}
        draft={draft}
        selected={chosen}
        look={look}
        onLook={(patch) => setLook((now) => ({ ...now, ...patch }))}
        onStyle={(patch) => { setDraft((now) => now && { ...now, style: { ...now.style, ...patch } }); if (draft?.isNew) setLook((now) => ({ ...now, ...patch })); }}
        onDone={commitDraft}
        onDelete={removeChosen}
        onRecolor={(hex) => run((file) => file.recolor(selected.page, selected.id, chosen.stroke && !(chosen.color?.hex !== "#000000" && chosen.color?.hex !== chosen.stroke.hex) ? { stroke: hex, fill: hex } : { fill: hex }), selected.page)}
        onSwap={(file) => choosePicture(file, (made) => run((pdf) => pdf.replaceImage(selected.page, selected.id, made.bytes, made.type, made.ratio), selected.page).then((id) => id && setSelected({ page: selected.page, id })))}
      />

      <div className="flex min-h-0 flex-1">
        {!narrow && side && <aside className={cn("shrink-0 border-r border-line bg-surface", side === "find" ? "w-[280px]" : "w-[168px]")}>{panel}</aside>}
        <main ref={scroller} className="relative min-w-0 flex-1 overflow-auto [scrollbar-gutter:stable] bg-slate-200/60 py-6 dark:bg-black/30">
          <div className="mx-auto w-max min-w-full space-y-6 px-3 sm:px-8">
            {zoom > 0 && sizes.map((size, index) => (
              <PageView
                key={index}
                doc={doc}
                index={index}
                size={size}
                zoom={zoom}
                stamp={stampOf(index)}
                tool={tool}
                look={look}
                selected={selected?.page === index ? selected : null}
                draft={draft?.page === index ? draft : null}
                onSelect={setSelected}
                onDraft={editDraft}
                onCommitDraft={commitDraft}
                onCancelDraft={() => setDraft(null)}
                onPlace={placeAt}
                onDrag={drawAt}
                onMove={moveItem}
                onField={fillField}
                onVisible={setCurrent}
              />
            ))}
          </div>
        </main>
      </div>

      <footer className="flex h-11 shrink-0 items-center gap-1 border-t border-line bg-surface px-3 text-[13px] text-ink">
        <span className="tabular-nums text-ink-muted">Page {Math.min(current + 1, sizes.length)} of {sizes.length}</span>
        <div className="ml-auto flex items-center">
          <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" className={ICON}><Minus className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => { byHand.current = false; fit(); }} title="Fit to width" className="h-9 min-w-14 rounded-lg tabular-nums hover:bg-canvas">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" className={ICON}><Plus className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </footer>

      <Sheet open={narrow && sheet} onOpenChange={setSheet}>
        <SheetContent side="left" className="w-[280px] border-line bg-surface p-0 pt-10"><SheetTitle className="sr-only">{side === "find" ? "Find and replace" : "Pages"}</SheetTitle>{narrow && panel}</SheetContent>
      </Sheet>
      <SignatureDialog open={signing} onOpenChange={setSigning} userId={user?.id} name={user?.full_name} onUse={(made) => { setStampImage({ bytes: dataBytes(made.image), type: "image/png", ratio: made.ratio }); setSigning(false); setTool("sign"); }} />
      <StampPagesDialog open={stamping} onOpenChange={setStamping} onApply={(options) => run((file) => file.stampPages(options)).then((count) => count && toast.success(`Added to ${count} ${count === 1 ? "page" : "pages"}`, { action: { label: "Undo", onClick: () => step("undo") } }))} />
      <AlertDialog open={restoring} onOpenChange={setRestoring}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader><AlertDialogTitle>Go back to the original?</AlertDialogTitle><AlertDialogDescription>The PDF returns to how it was when you uploaded it. You can undo this until you close the editor.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-xl">Keep my changes</AlertDialogCancel><AlertDialogAction onClick={restoreOriginal} className="rounded-xl">Go back</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
