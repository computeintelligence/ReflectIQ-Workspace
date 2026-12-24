import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { backend } from "@/api/backend";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { KIND_META, docPath } from "@/lib/office";

// Ctrl/Cmd+K inside any studio: its commands, its templates and the files
// already in Storage, one keystroke away.
export function useCommandShortcut(onOpen) {
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpen]);
}

export default function CommandPalette({ open, onOpenChange, commands = [], templates = [], onPickTemplate, placeholder }) {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    backend.entities.DocFile.list({ sort: "-updated_date", limit: 8 })
      .then((page) => {
        if (alive) setFiles(page?.items || (Array.isArray(page) ? page : []));
      })
      .catch(() => {
        if (alive) setFiles([]);
      });
    return () => {
      alive = false;
    };
  }, [open]);

  const run = (action) => {
    onOpenChange(false);
    if (action) setTimeout(action, 10);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={placeholder || "Search commands, templates and files…"} />
      <CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>

        {commands.length > 0 && (
          <CommandGroup heading="Commands">
            {commands.map((command) => (
              <CommandItem
                key={command.label}
                value={`${command.label} ${command.hint || ""}`}
                onSelect={() => run(command.run)}
              >
                {command.icon && <command.icon className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="truncate">{command.label}</span>
                {command.hint && <span className="ml-auto shrink-0 text-[10px] text-ink-muted">{command.hint}</span>}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {templates.length > 0 && onPickTemplate && (
          <CommandGroup heading="Templates">
            {templates.map((template) => (
              <CommandItem
                key={template.id}
                value={`${template.name} ${template.kind || ""}`}
                onSelect={() => run(() => onPickTemplate(template))}
              >
                <span className="mr-2" aria-hidden="true">
                  {template.emoji}
                </span>
                <span className="truncate">{template.name}</span>
                {template.kind && (
                  <span className="ml-auto shrink-0 text-[10px] text-ink-muted">{template.kind}</span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {files.length > 0 && (
          <CommandGroup heading="Storage">
            {files.map((file) => (
              <CommandItem
                key={file.id}
                value={`${file.title} ${KIND_META[file.kind]?.label || file.kind}`}
                onSelect={() => run(() => navigate({ to: docPath(file) }))}
              >
                <span className="mr-2 shrink-0 text-[10px] font-semibold uppercase text-ink-muted">
                  {KIND_META[file.kind]?.label || file.kind}
                </span>
                <span className="truncate">{file.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}