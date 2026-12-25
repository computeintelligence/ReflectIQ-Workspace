import {
  Bell, Bot, CalendarClock, CalendarPlus, ClipboardList, Clock, FilePlus2, FileText, GitBranch, Globe, Hand, Inbox,
  ListChecks, Plug, Repeat, Send, Split, Table2, Variable, Webhook,
} from "lucide-react";
import { groupOf } from "@/lib/automations/catalog";
import { cn } from "@/lib/utils";

const ICONS = {
  "trigger.manual": Hand,
  "trigger.schedule": CalendarClock,
  "trigger.form": ClipboardList,
  "trigger.email": Inbox,
  "trigger.file": FilePlus2,
  "trigger.webhook": Webhook,
  "logic.if": GitBranch,
  "logic.switch": Split,
  "logic.loop": Repeat,
  "logic.wait": Clock,
  "logic.set": Variable,
  "ai.ask": Bot,
  "workspace.document": FileText,
  "workspace.sheet": Table2,
  "workspace.responses": ListChecks,
  "workspace.notify": Bell,
  "app.email": Send,
  "app.event": CalendarPlus,
  "app.action": Plug,
  "http.request": Globe,
};

// A step's mark: its own symbol in its group's colour.
export default function StepIcon({ kind, className }) {
  const Icon = ICONS[kind] || Plug;
  const tone = groupOf(kind)?.tone || "#64748b";
  return (
    <span
      className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", className)}
      style={{ background: `color-mix(in srgb, ${tone} 13%, transparent)`, color: tone }}
      aria-hidden="true"
    >
      <Icon className="h-1/2 w-1/2" />
    </span>
  );
}
