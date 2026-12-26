import { Copy, FileDown, MoreHorizontal, PencilLine, Play, Settings2, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

function Item({ icon: Icon, onSelect, danger, children }) {
  return (
    <DropdownMenuItem onSelect={onSelect} className={cn("rounded-xl text-[13px]", danger && "text-destructive focus:text-destructive")}>
      <Icon className="mr-2.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
      {children}
    </DropdownMenuItem>
  );
}

export default function RowMenu({ automation, actions, onDialog }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`More for ${automation.name}`} title="More" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-ink data-[state=open]:bg-muted">
        <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-2xl border-line bg-surface p-1.5">
        <Item icon={SquareArrowOutUpRight} onSelect={() => actions.open(automation.id)}>Open</Item>
        {automation.published_at && <Item icon={Play} onSelect={() => actions.runNow(automation.id)}>Run now</Item>}
        <Item icon={PencilLine} onSelect={() => onDialog("rename", [automation])}>Rename</Item>
        <Item icon={Settings2} onSelect={() => onDialog("settings", [automation])}>Settings</Item>
        <Item icon={Copy} onSelect={() => actions.duplicate(automation)}>Duplicate</Item>
        <Item icon={FileDown} onSelect={() => actions.exportFile(automation)}>Export file</Item>
        <DropdownMenuSeparator className="bg-line" />
        <Item icon={Trash2} danger onSelect={() => onDialog("delete", [automation])}>Delete</Item>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
