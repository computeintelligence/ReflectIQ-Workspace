import { useEffect, useRef, useState } from "react";
import { Check, Copy, RotateCcw, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Mini, Tick } from "@/components/slides/studio/ui";
import { newId } from "@/lib/sheet/model";
import { parseRef, refOf } from "@/lib/sheet/refs";
import { Box, Label, Small, cn, field, ghost, main, when } from "./bits";

const newKey = () => `${crypto.randomUUID()}${crypto.randomUUID().slice(0, 8)}`;

export function CommentsPanel({ wb, run, me, onGo }) {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const [reply, setReply] = useState({});
  const { doc, sel, index } = wb;
  const all = doc.sheets.flatMap((sheet, at) => (sheet.hidden ? [] : Object.entries(sheet.cells).flatMap(([key, cell]) => (cell.c || []).map((item) => { const ref = parseRef(key); return { item, key, sheet: at, name: sheet.name, r: ref.row, c: ref.col }; })))).filter(({ item }) => done || !item.done).sort((a, b) => (a.sheet === index ? 0 : 1) - (b.sheet === index ? 0 : 1) || (a.item.at < b.item.at ? 1 : -1));
  const add = () => { if (text.trim()) { run("addComment", { text: text.trim() }); setText(""); } };
  return (
    <Box>
      <textarea autoFocus aria-label="New comment" rows={3} value={text} maxLength={2000} placeholder={`Comment on ${refOf(sel.r, sel.c)}`} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) add(); }} className={cn(field, "h-auto resize-y py-1.5")} />
      <button type="button" className={main} disabled={!text.trim()} onClick={add}>Add comment</button>
      <Tick label="Show resolved" checked={done} onChange={setDone} />
      {!all.length && <Small>No comments yet.</Small>}
      {all.map(({ item, key, sheet, name, r, c }) => (
        <article key={item.id} className={cn("rounded border p-2", sheet === index && r === sel.r && c === sel.c ? "border-[#217346]" : "border-[#e0e0e0]", item.done && "opacity-60")}>
          <button type="button" className="block w-full text-left" onClick={() => onGo({ sheet, r, c })}><span className="flex justify-between gap-2"><b className="truncate">{item.by}</b><span className="shrink-0 text-[11px] text-[#5b6475]">{sheet === index ? key : `${name}!${key}`}</span></span><span className="block text-[11px] text-[#5b6475]">{when(item.at)}</span><span className="mt-1 block whitespace-pre-wrap break-words">{item.text}</span></button>
          {(item.replies || []).map((one) => <p key={one.id} className="mt-1.5 break-words border-l-2 border-[#dcdcdc] pl-2"><b>{one.by}</b> {one.text}</p>)}
          {sheet === index && <div className="mt-2 flex gap-1"><input aria-label="Reply" value={reply[item.id] || ""} placeholder="Reply, then Enter" onChange={(event) => setReply({ ...reply, [item.id]: event.target.value })} onKeyDown={(event) => { const words = (reply[item.id] || "").trim(); if (event.key === "Enter" && words) { run("replyComment", { r, c, id: item.id, text: words }); setReply({ ...reply, [item.id]: "" }); } }} className={cn(field, "h-7")} /><Mini icon={item.done ? RotateCcw : Check} label={item.done ? "Reopen" : "Resolve"} onClick={() => run("resolveComment", { r, c, id: item.id, done: !item.done })} /><Mini icon={Trash2} label="Delete comment" onClick={() => run("deleteComment", { r, c, id: item.id })} /></div>}
        </article>
      ))}
      <span className="sr-only">Signed in as {me.name}</span>
    </Box>
  );
}

export function ChatPanel({ wb, run, me, room }) {
  const [text, setText] = useState("");
  const end = useRef(null);
  const chat = wb.doc.chat || [];
  const { clearUnread, people } = room;
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); clearUnread(); }, [chat.length, clearUnread]);
  const send = (event) => { event.preventDefault(); if (text.trim()) { run("chat", text.trim()); setText(""); } };
  return (
    <div className="flex h-full min-h-[260px] flex-col">
      <p className="px-3 py-2 text-[12px] text-[#5b6475]">{people.length > 1 ? people.map((person) => (person.me ? `${person.name} (you)` : person.name)).join(", ") : "Only you are here. Share an edit link to invite others."}</p>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3">{chat.map((item) => <div key={item.id} className={cn("max-w-[90%] rounded-lg px-2.5 py-1.5", item.userId === me.id ? "ml-auto bg-[#e6f2ea]" : "border border-[#e0e0e0]")}><p className="text-[11px] text-[#5b6475]">{item.by}, {when(item.at)}</p><p className="whitespace-pre-wrap break-words">{item.text}</p></div>)}<span ref={end} /></div>
      <form className="flex gap-1 p-3" onSubmit={send}><input aria-label="Message" value={text} maxLength={1000} placeholder="Write a message" onChange={(event) => setText(event.target.value)} className={field} /><button type="submit" aria-label="Send" disabled={!text.trim()} className={ghost}><Send className="h-4 w-4" aria-hidden="true" /></button></form>
    </div>
  );
}

export function SharePanel({ wb, file, shared, sealed }) {
  if (shared) return <Box><Small>This spreadsheet was shared with you. Only its owner can change who has access.</Small></Box>;
  if (sealed) return <Box><Small>This file is encrypted with a password, so it can&apos;t be shared by link. Remove the password in Protection › Encrypt first.</Small></Box>;
  const share = wb.doc.share || {};
  const { origin } = window.location;
  const set = (patch) => wb.quiet((now) => { const next = { ...now, share: { ...now.share, ...patch } }; if ("key" in patch) next.collabKey = patch.key ? newKey() : undefined; return next; });
  const row = (on, title, about, url, change) => (
    <section className="space-y-2 rounded border border-[#e0e0e0] p-2.5">
      <Tick label={title} checked={Boolean(on)} onChange={change} />
      <Small>{about}</Small>
      {on && <div className="flex gap-1"><input readOnly aria-label={`${title} link`} value={url} onFocus={(event) => event.target.select()} className={cn(field, "text-[12px]")} /><button type="button" aria-label="Copy link" className={ghost} onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Link copied"), () => toast("Select the link and copy it."))}><Copy className="h-4 w-4" aria-hidden="true" /></button></div>}
    </section>
  );
  return (
    <Box>
      {row(share.view, "Anyone with the link can view", "Opens without signing in. Shows values only: no formulas, hidden cells, comments or chat.", `${origin}/sheet/${file.id}`, (view) => set({ view }))}
      {row(share.edit, "People with the link can edit", "They sign in to ReflectIQ and work with you live.", `${origin}/sheets/${file.id}?key=${share.key}`, (edit) => set(edit ? { edit: true, key: newKey() } : { edit: false, key: undefined }))}
      {share.edit && <button type="button" className={cn(ghost, "w-full")} onClick={() => { set({ key: newKey() }); toast.success("The old edit link no longer works"); }}>Replace the edit link</button>}
    </Box>
  );
}

export const snapshotOf = ({ sheets, names, region, theme, watch }) => ({ sheets, names, region, ...(theme ? { theme } : {}), ...(watch ? { watch } : {}) });
// The oldest go first, and the file never grows without end.
export const keepVersions = (list) => { const out = list.slice(0, 20); while (out.length > 1 && JSON.stringify(out).length > 2_000_000) out.pop(); return out; };

export function VersionsPanel({ wb, me, shared, onRestore }) {
  const [name, setName] = useState("");
  const list = wb.doc.versions || [];
  if (shared) return <Box><Small>Versions are kept by the file&apos;s owner.</Small></Box>;
  const add = (event) => { event.preventDefault(); wb.quiet((now) => ({ ...now, versions: keepVersions([{ id: newId("v"), at: new Date().toISOString(), by: me.name, name: name.trim(), doc: snapshotOf(now) }, ...(now.versions || [])]) })); setName(""); toast.success("Version saved"); };
  return (
    <Box>
      <form className="space-y-2" onSubmit={add}><Label text="Name this version (optional)"><input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} className={field} /></Label><button type="submit" className={main}>Save a version now</button></form>
      {!list.length && <Small>A version is also saved by itself when you start changing a file you haven&apos;t changed for a while.</Small>}
      {list.map((item) => <div key={item.id} className="flex items-center gap-1 rounded border border-[#e2e2e2] p-2"><span className="min-w-0 flex-1"><b className="block truncate">{item.name || when(item.at)}</b><span className="block text-[11px] text-[#5b6475]">{item.name ? `${when(item.at)}, ` : ""}{item.by}</span></span><button type="button" className={cn(ghost, "h-7 px-2")} onClick={() => onRestore(item)}>Restore</button><Mini icon={Trash2} label="Delete version" onClick={() => wb.quiet((now) => ({ ...now, versions: now.versions.filter((one) => one.id !== item.id) }))} /></div>)}
    </Box>
  );
}

/* ---------- protection ---------- */

function PassForm({ button, about, again, required, onSubmit }) {
  const [pass, setPass] = useState("");
  const [twice, setTwice] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (event) => { event.preventDefault(); if (again && pass !== twice) { toast("The two passwords don't match."); return; } setBusy(true); try { await onSubmit(pass); setPass(""); setTwice(""); } finally { setBusy(false); } };
  return (
    <form className="space-y-3 p-3" onSubmit={send}>
      <Small>{about}</Small>
      <Label text={required ? "Password" : "Password (optional)"}><input type="password" autoComplete="new-password" value={pass} onChange={(event) => setPass(event.target.value)} className={field} /></Label>
      {again && <Label text="Repeat the password"><input type="password" autoComplete="new-password" value={twice} onChange={(event) => setTwice(event.target.value)} className={field} /></Label>}
      <button type="submit" className={main} disabled={busy || (required && !pass)}>{busy ? "Working…" : button}</button>
    </form>
  );
}

export function ProtectSheetPanel({ wb, run }) {
  const { sheet } = wb;
  if (!sheet.locked) return <PassForm key="on" button="Protect this sheet" again about="Locked cells can't be changed. Turn “Locked Cell” off for cells people should still fill in. Without a password anyone can turn it off." onSubmit={(pass) => run("lockSheet", pass)} />;
  return sheet.pass ? <PassForm key="off" button="Turn protection off" required about="This sheet is protected with a password." onSubmit={(pass) => run("unlockSheet", pass)} /> : <Box><Small>This sheet is protected without a password.</Small><button type="button" className={main} onClick={() => run("unlockSheet")}>Turn protection off</button></Box>;
}
export function ProtectBookPanel({ wb, run }) {
  const { doc } = wb;
  if (!doc.locked) return <PassForm key="on" button="Protect the workbook" again about="Sheets can't be added, renamed, moved, hidden or deleted. Their cells can still be changed." onSubmit={(pass) => run("lockWorkbook", pass)} />;
  return doc.lockPass ? <PassForm key="off" button="Turn protection off" required about="The workbook's structure is protected with a password." onSubmit={(pass) => run("unlockWorkbook", pass)} /> : <Box><Small>The workbook&apos;s structure is protected without a password.</Small><button type="button" className={main} onClick={() => run("unlockWorkbook")}>Turn protection off</button></Box>;
}
export function EncryptPanel({ sealed, shared, onSeal }) {
  if (shared) return <Box><Small>Only the file&apos;s owner can encrypt it.</Small></Box>;
  if (sealed) return <Box><Small>This file is encrypted. It opens only with its password.</Small><button type="button" className={cn(ghost, "w-full")} onClick={() => onSeal("")}>Remove the password</button></Box>;
  return <PassForm button="Encrypt the file" required again about="The file is encrypted on this device before it is saved. If you forget the password nobody can open it, and we can't reset it. Share links stop working, and automations can't add rows to it." onSubmit={onSeal} />;
}

export function RangesPanel({ wb, run, opened, onOpen }) {
  const [name, setName] = useState("");
  const [pass, setPass] = useState("");
  const { sheet, area } = wb;
  const list = sheet.ranges || [];
  const add = async (event) => { event.preventDefault(); await run("addRange", { name: name.trim() || `Range ${list.length + 1}`, password: pass }); setName(""); setPass(""); };
  const at = (one) => `${refOf(one.r1, one.c1)}:${refOf(one.r2, one.c2)}`;
  return (
    <Box>
      <Small>These cells can still be changed while the sheet is protected, by anyone or only with a password.</Small>
      {sheet.locked ? <Small>Turn sheet protection off to add or remove ranges.</Small> : <form className="space-y-2" onSubmit={add}><Label text={`Name for ${at(area)}`}><input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} className={field} /></Label><Label text="Password (optional)"><input type="password" autoComplete="new-password" value={pass} onChange={(event) => setPass(event.target.value)} className={field} /></Label><button type="submit" className={main}>Allow changes to {at(area)}</button></form>}
      {list.map((item) => <div key={item.id} className="flex items-center gap-1 rounded border border-[#e2e2e2] p-2"><span className="min-w-0 flex-1"><b className="block truncate">{item.name}</b><span className="block text-[11px] text-[#5b6475]">{at(item.area)}{item.pass ? (opened.has(item.id) ? ", unlocked for you" : ", password") : ""}</span></span>{item.pass && !opened.has(item.id) && sheet.locked && <button type="button" className={cn(ghost, "h-7 px-2")} onClick={() => onOpen(item)}>Unlock</button>}{!sheet.locked && <Mini icon={Trash2} label="Remove range" onClick={() => run("removeRange", item.id)} />}</div>)}
      {list.length > 0 && !sheet.locked && <Small>Protect the sheet for these to take effect.</Small>}
    </Box>
  );
}
