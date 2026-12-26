import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ClipboardList, FileText, Loader2, MessageSquarePlus, Palette, Presentation, Table2, Upload, Video, Workflow } from "lucide-react";
import { toast } from "sonner";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { createDocument } from "@/lib/documents";
import { createDoc, docPath } from "@/lib/office";

const FILES = [
  { kind: "docx", label: "Document", icon: FileText },
  { kind: "sheet", label: "Spreadsheet", icon: Table2 },
  { kind: "slides", label: "Presentation", icon: Presentation },
  { kind: "form", label: "Form", icon: ClipboardList },
];
const PLACES = [
  { to: "/design", label: "Design", icon: Palette },
  { to: "/automations", label: "Automation", icon: Workflow },
  { to: "/meet", label: "Meeting", icon: Video },
  { to: "/storage", label: "Upload a file", icon: Upload },
];

// The plus button: start anything, from anywhere.
export default function CreateMenu({ children, side = "right", align = "start" }) {
  const navigate = useNavigate();
  const { newChat } = useReflectIQ();
  const [busy, setBusy] = useState(false);

  const start = async (kind) => {
    if (busy) return;
    setBusy(true);
    try {
      const record = kind === "docx" ? await createDocument() : await createDoc(kind);
      navigate({ to: kind === "docx" ? `/composer/${record.id}` : docPath(record) });
    } catch (error) {
      toast.error(error?.message || "We couldn't create that file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{busy ? <button type="button" disabled className="round-button h-9 w-9"><Loader2 className="h-4 w-4 animate-spin" aria-label="Creating" /></button> : children}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align} sideOffset={10} className="w-52 rounded-2xl p-1.5">
        <DropdownMenuLabel className="text-[11px] font-medium text-ink-muted">Create new</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => { newChat(); navigate({ to: "/reflectiq" }); }}><MessageSquarePlus className="mr-2 h-4 w-4" aria-hidden="true" />Chat</DropdownMenuItem>
        {FILES.map(({ kind, label, icon: Icon }) => (
          <DropdownMenuItem key={kind} onSelect={() => start(kind)}><Icon className="mr-2 h-4 w-4" aria-hidden="true" />{label}</DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {PLACES.map(({ to, label, icon: Icon }) => (
          <DropdownMenuItem key={to} onSelect={() => navigate({ to })}><Icon className="mr-2 h-4 w-4" aria-hidden="true" />{label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
