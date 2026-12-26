import { useEffect, useRef, useState } from "react";
import { Eraser, PenLine, Trash2, Type, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { deleteSignature, kindOf, readSignatures, saveSignature, syncSignatures, trimInk } from "@/lib/pdf/signatures";
import { cn } from "@/lib/utils";

const SCRIPTS = ["Dancing Script", "Great Vibes", "Caveat", "Homemade Apple"];
const INK = ["#14213d", "#1d4ed8", "#111111"];
const [WIDTH, HEIGHT] = [1200, 420];

function loadScripts() {
  if (document.getElementById("signature-fonts")) return;
  const link = document.createElement("link");
  link.id = "signature-fonts";
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${SCRIPTS.map((name) => `family=${name.replace(/ /g, "+")}`).join("&")}&display=swap`;
  document.head.append(link);
}

// Make a signature once by drawing, typing or uploading it, then place it on any
// PDF. Saved ones go to the account. `manage` is the library's "My signatures":
// add and delete ahead of time, with no page to place them on.
export default function SignatureDialog({ open, onOpenChange, userId, name, onUse, manage = false }) {
  const [kind, setKind] = useState("signature");
  const [saved, setSaved] = useState([]);
  const [making, setMaking] = useState(false);
  const [tab, setTab] = useState("draw");
  const [ink, setInk] = useState(INK[0]);
  const [typed, setTyped] = useState("");
  const [script, setScript] = useState(SCRIPTS[0]);
  const [uploaded, setUploaded] = useState(null);
  const [inked, setInked] = useState(false);
  const pad = useRef(null);
  const pen = useRef(null);

  useEffect(() => {
    if (!open) return;
    loadScripts();
    let alive = true;
    const list = readSignatures(userId);
    setSaved(list);
    setMaking(!list.length);
    setKind("signature");
    setUploaded(null);
    setInked(false);
    syncSignatures(userId)
      .then((synced) => {
        if (!alive) return;
        setSaved(synced);
        if (synced.length && !list.length) setMaking(false);
      })
      .catch((problem) => alive && toast.error(`We couldn't sync your signatures with your account. ${problem.message || ""}`));
    return () => {
      alive = false;
    };
  }, [open, userId]);

  const initials = (name || "").split(/\s+/).filter(Boolean).map((part) => part[0].toUpperCase()).join("").slice(0, 4);
  useEffect(() => {
    if (open) setTyped(kind === "initials" ? initials : name || "");
  }, [open, kind, name, initials]);

  const point = (event) => {
    const box = pad.current.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * WIDTH, ((event.clientY - box.top) / box.height) * HEIGHT];
  };
  const stroke = (from, to, wide) => {
    const context = pad.current.getContext("2d");
    context.strokeStyle = ink;
    context.lineWidth = wide;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(...from);
    context.lineTo(...to);
    context.stroke();
  };
  const down = (event) => {
    event.preventDefault();
    pad.current.setPointerCapture?.(event.pointerId);
    const start = point(event);
    pen.current = { at: start, wide: 7 };
    stroke(start, start, 7);
    setInked(true);
  };
  const move = (event) => {
    if (!pen.current) return;
    const next = point(event);
    const { at, wide } = pen.current;
    // Faster is thinner, the way a real pen behaves.
    const goal = Math.max(3.5, 9 - Math.hypot(next[0] - at[0], next[1] - at[1]) / 9);
    const width = wide + (goal - wide) * 0.3;
    stroke(at, next, width);
    pen.current = { at: next, wide: width };
  };
  const clear = () => {
    pad.current.getContext("2d").clearRect(0, 0, WIDTH, HEIGHT);
    setInked(false);
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const picture = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / picture.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(picture.width * scale);
      canvas.height = Math.round(picture.height * scale);
      canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
      const cut = trimInk(canvas, true);
      if (!cut) throw new Error();
      setUploaded(cut);
    } catch {
      toast.error("We couldn't find a signature in that picture. Use a clear photo of dark ink on white paper.");
    }
  };

  const make = async () => {
    if (tab === "upload") return uploaded;
    if (tab === "draw") return inked ? trimInk(pad.current) : null;
    const words = typed.trim();
    if (!words) return null;
    await document.fonts.load(`160px "${script}"`, words);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    context.font = `160px "${script}"`;
    canvas.width = Math.ceil(context.measureText(words).width) + 160;
    canvas.height = 360;
    context.font = `160px "${script}"`;
    context.fillStyle = ink;
    context.fillText(words, 80, 220);
    return trimInk(canvas);
  };

  const use = async () => {
    const made = await make();
    if (!made) return toast.error(kind === "initials" ? "Add your initials first." : "Add your signature first.");
    const item = { id: Date.now(), kind, ...made };
    setSaved((now) => [item, ...now]);
    saveSignature(userId, item)
      .then(() => manage && toast.success("Saved to your account"))
      .catch((problem) => toast.error(`Saved in this browser only: we couldn't save it to your account. ${problem.message || ""}`));
    if (manage) {
      clear();
      setUploaded(null);
      setMaking(false);
    } else onUse(made);
    return undefined;
  };
  const forget = async (item) => {
    try {
      await deleteSignature(userId, item);
      const next = readSignatures(userId);
      setSaved(next);
      if (!next.length) setMaking(true);
    } catch (problem) {
      toast.error(`We couldn't delete that. ${problem.message || ""}`);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-xl overflow-y-auto rounded-2xl">
        <DialogTitle className="text-lg font-bold">{making ? `Add your ${kind}` : manage ? "My signatures" : "Choose a signature"}</DialogTitle>
        <DialogDescription>{manage ? "Saved to your account, ready to place on any PDF." : making ? "Use it on this PDF and the next ones." : "Pick one, then click where it goes on the page."}</DialogDescription>

        {!making && (
          <div className="grid gap-3 sm:grid-cols-2">
            {saved.map((item) => (
              <div key={item.id} className="group relative">
                {manage
                  ? <div className="grid h-28 w-full place-items-center rounded-xl border border-line bg-white p-4"><img src={item.image} alt={`Saved ${kindOf(item)}`} className="max-h-20 max-w-full object-contain" /></div>
                  : <button type="button" onClick={() => onUse(item)} aria-label={`Use this ${kindOf(item)}`} className="grid h-28 w-full place-items-center rounded-xl border border-line bg-white p-4 hover:border-brand-violet"><img src={item.image} alt="" className="max-h-20 max-w-full object-contain" /></button>}
                {kindOf(item) === "initials" && <span className="pointer-events-none absolute left-2 top-2 text-[11px] font-semibold text-slate-500">Initials</span>}
                <button type="button" onClick={() => forget(item)} aria-label={`Delete this ${kindOf(item)}`} className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-600"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            ))}
            <button type="button" onClick={() => setMaking(true)} className="grid h-28 place-items-center rounded-xl border border-dashed border-line text-[13.5px] font-semibold text-brand-violet hover:border-brand-violet">Make a new one</button>
          </div>
        )}

        {making && (
          <>
            <div role="group" aria-label="What to add" className="flex gap-2">
              {[["signature", "Signature"], ["initials", "Initials"]].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setUploaded(null); clear(); }} className="h-9 rounded-full border border-line px-4 text-[13px] font-semibold text-ink-muted aria-pressed:border-brand-violet aria-pressed:text-brand-violet">{label}</button>
              ))}
            </div>
            <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-canvas p-1">
              {[["draw", "Draw", PenLine], ["type", "Type", Type], ["upload", "Upload", Upload]].map(([id, label, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("inline-flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-semibold", tab === id ? "bg-surface text-ink shadow-soft" : "text-ink-muted")}><Icon className="h-4 w-4" aria-hidden="true" />{label}</button>
              ))}
            </div>

            <div className={cn("relative overflow-hidden rounded-xl border border-line bg-white", tab !== "draw" && "hidden")}>
              <canvas ref={pad} width={WIDTH} height={HEIGHT} aria-label="Draw your signature" onPointerDown={down} onPointerMove={move} onPointerUp={() => { pen.current = null; }} onPointerCancel={() => { pen.current = null; }} className="block w-full cursor-crosshair touch-none" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 bottom-12 border-b border-dashed border-slate-300" />
              {!inked && <p className="pointer-events-none absolute inset-0 grid place-items-center text-[14px] text-slate-500">Sign with your mouse, pen or finger</p>}
              {inked && <button type="button" onClick={clear} className="absolute right-2 top-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-600"><Eraser className="h-4 w-4" aria-hidden="true" />Clear</button>}
            </div>

            {tab === "type" && (
              <div className="space-y-3">
                <input value={typed} onChange={(event) => setTyped(event.target.value.slice(0, 60))} placeholder="Your name" aria-label="Your name" className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink outline-none focus:border-brand-violet/50" />
                <div className="grid grid-cols-2 gap-2">
                  {SCRIPTS.map((item) => <button key={item} type="button" aria-pressed={script === item} onClick={() => setScript(item)} style={{ fontFamily: `"${item}", cursive`, color: ink }} className={cn("h-20 truncate rounded-xl border bg-white px-3 text-[28px]", script === item ? "border-brand-violet ring-2 ring-brand-violet/20" : "border-line")}>{typed || "Your name"}</button>)}
                </div>
              </div>
            )}

            {tab === "upload" && (
              <label className="grid h-44 cursor-pointer place-items-center rounded-xl border border-dashed border-line bg-white p-4 text-center hover:border-brand-violet">
                {uploaded ? <img src={uploaded.image} alt="Your signature" className="max-h-32 max-w-full object-contain" /> : <span className="text-[13.5px] text-slate-600"><Upload className="mx-auto mb-2 h-6 w-6 text-brand-violet" aria-hidden="true" />Choose a photo of your signature on white paper.<br />The paper is removed for you.</span>}
                <input type="file" accept="image/*" onChange={upload} className="sr-only" />
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {tab !== "upload" && INK.map((color) => <button key={color} type="button" onClick={() => { setInk(color); if (tab === "draw") clear(); }} aria-label="Ink colour" aria-pressed={ink === color} className="h-8 w-8 rounded-full ring-offset-2 ring-offset-surface aria-pressed:ring-2 aria-pressed:ring-brand-violet" style={{ backgroundColor: color }} />)}
              <div className="ml-auto flex gap-2">
                {saved.length > 0 && <Button variant="ghost" onClick={() => setMaking(false)} className="h-11 rounded-xl">Back</Button>}
                <Button onClick={use} className="btn-brand h-11 rounded-full px-5">{manage ? `Save ${kind}` : `Use ${kind}`}</Button>
              </div>
            </div>
            <p className="text-[12px] text-ink-muted">Saved privately to your account, so you can use it again on any device.</p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
