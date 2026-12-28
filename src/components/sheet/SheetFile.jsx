import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import DocTitle from "@/components/office/DocTitle";
import SheetEditor from "@/components/office/SheetEditor";
import { seal, unseal } from "@/lib/sheet/crypt";
import { useWorkspace } from "@/hooks/useWorkspace";

// One spreadsheet as it is stored. A file with a password is opened here, in the
// browser, and sealed again every time it is saved.
export default function SheetFile({ file, save, user }) {
  const navigate = useNavigate();
  const { displayName } = useWorkspace();
  const [open, setOpen] = useState(() => (file.snapshot?.sealed ? null : { file }));
  const [password, setPassword] = useState("");
  const [starred, setStarred] = useState(Boolean(file.starred));
  if (!open) return <Gate file={file} onOpen={(snapshot, pass) => { setPassword(pass); setOpen({ file: { ...file, snapshot } }); }} />;
  const me = { id: user?.id, name: displayName || "You" };
  return (
    <SheetEditor
      key={file.id}
      file={open.file}
      title={file.title}
      me={me}
      shared={Boolean(file.shared)}
      sealed={Boolean(password)}
      starred={starred}
      onSeal={setPassword}
      onStar={() => { const next = !starred; setStarred(next); if (!file.shared) save({ starred: next }).catch(() => setStarred(!next)); }}
      onLeave={() => navigate({ to: "/sheets" })}
      onWorkspace={() => navigate({ to: "/home" })}
      onSnapshot={async ({ snapshot }) => save({ snapshot: password ? await seal(snapshot, password) : snapshot })}
      name={<DocTitle value={file.title} onSave={(title) => save({ title })} className="h-10 w-full rounded-md border-[#d4d4d4] bg-white px-2 text-[16px] font-semibold text-[#262626]" />}
    />
  );
}

function Gate({ file, onOpen }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async (event) => { event.preventDefault(); setBusy(true); try { onOpen(await unseal(file.snapshot, pass), pass); } catch (error) { setProblem(error.message); setBusy(false); } };
  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-[#f1f1f1] p-4 text-[#262626]">
      <form onSubmit={send} className="w-full max-w-sm space-y-4 rounded-xl border border-[#d9d9d9] bg-white p-6">
        <LockKeyhole className="h-7 w-7 text-[#217346]" aria-hidden="true" />
        <div><h1 className="break-words text-lg font-semibold">{file.title}</h1><p className="mt-1 text-sm text-[#5b6475]">This spreadsheet is encrypted. Enter its password to open it.</p></div>
        <input autoFocus type="password" aria-label="Password" autoComplete="off" value={pass} onChange={(event) => { setPass(event.target.value); setProblem(""); }} className="h-10 w-full rounded-md border border-[#cfcfcf] px-3 text-[16px] outline-none focus:border-[#217346]" />
        {problem && <p role="alert" className="text-sm text-[#b42318]">{problem}</p>}
        <button type="submit" disabled={!pass || busy} className="h-10 w-full rounded-md bg-[#217346] font-semibold text-white hover:bg-[#1a5c38] disabled:opacity-50">{busy ? "Opening…" : "Open"}</button>
        <Link to="/sheets" className="block text-center text-sm underline">Back to spreadsheets</Link>
      </form>
    </main>
  );
}
