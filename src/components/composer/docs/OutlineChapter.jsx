import { useState } from "react";
import { Draggable } from "@hello-pangea/dnd";
import { Copy, EyeOff, Link2, MoreVertical, Pencil, Plus, Smile, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const EMOJIS = ["📖", "✍️", "🌙", "⭐", "🔥", "🌊", "🌿", "💡", "🎯", "🧭", "❤️", "🎨"];

function Item({ icon: Icon, onSelect, children, destructive }) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className={cn("rounded-lg text-[13px]", destructive && "text-destructive focus:text-destructive")}
    >
      <Icon className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
      {children}
    </DropdownMenuItem>
  );
}

// One chapter in the outline: drag to reorder, double-click to rename, and the
// menu beside it holds the rest.
export default function OutlineChapter({
  chapter,
  index,
  active,
  bookId,
  onSelect,
  onAddChapter,
  onDuplicate,
  onRename,
  onEmoji,
  onDelete,
  onHideOutline,
}) {
  const [renaming, setRenaming] = useState(false);
  const [value, setValue] = useState(chapter.title || "");

  const commit = () => {
    setRenaming(false);
    const next = value.trim();
    if (next && next !== (chapter.title || "")) onRename(chapter, next);
    else setValue(chapter.title || "");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/composer/${bookId}/chapters/${chapter.id}`
      );
      toast.success("Chapter link copied");
    } catch {
      toast.error("We couldn't copy that link.");
    }
  };

  return (
    <Draggable draggableId={chapter.id} index={index}>
      {(provided, snapshot) => (
        <li
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...(renaming ? {} : provided.dragHandleProps)}
          className={cn(
            "group flex items-center gap-0.5 rounded-lg pr-0.5",
            snapshot.isDragging && "bg-surface shadow-soft",
            active ? "bg-brand-violet/10" : "hover:bg-muted"
          )}
        >
          {renaming ? (
            <input
              autoFocus
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onBlur={commit}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commit();
                }
                if (event.key === "Escape") {
                  setRenaming(false);
                  setValue(chapter.title || "");
                }
              }}
              aria-label="Chapter title"
              className="my-0.5 ml-1 h-6 min-w-0 flex-1 rounded-md border border-line bg-surface px-1.5 text-xs text-ink outline-none focus:border-brand-violet"
            />
          ) : (
            <button
              type="button"
              onClick={() => onSelect(chapter)}
              onDoubleClick={() => setRenaming(true)}
              title={chapter.title || "Untitled chapter"}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-xs transition-colors",
                active ? "font-semibold text-brand-violet" : "text-ink-muted hover:text-ink"
              )}
            >
              <span className="w-4 shrink-0 text-center text-[11px] tabular-nums opacity-70">
                {chapter.emoji || index + 1}
              </span>
              <span className="truncate">{chapter.title || "Untitled chapter"}</span>
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Options for ${chapter.title || "this chapter"}`}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-0 transition-opacity hover:bg-muted hover:text-ink focus:opacity-100 data-[state=open]:opacity-100 group-hover:opacity-100"
              >
                <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 rounded-xl">
              <Item icon={Plus} onSelect={onAddChapter}>
                Add a chapter
              </Item>
              <Item icon={Copy} onSelect={() => onDuplicate(chapter)}>
                Duplicate
              </Item>
              <Item icon={Pencil} onSelect={() => setRenaming(true)}>
                Rename
              </Item>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="rounded-lg text-[13px]">
                  <Smile className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  Choose emoji
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-[178px] rounded-xl p-1">
                  <div className="grid grid-cols-6 gap-0.5">
                    {EMOJIS.map((emoji) => (
                      <DropdownMenuItem
                        key={emoji}
                        onSelect={() => onEmoji(chapter, emoji)}
                        className="flex h-7 w-7 items-center justify-center rounded-md p-0 text-sm"
                      >
                        {emoji}
                      </DropdownMenuItem>
                    ))}
                  </div>
                  <DropdownMenuItem
                    onSelect={() => onEmoji(chapter, "")}
                    className="mt-1 rounded-md text-[12px]"
                  >
                    No emoji
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <Item icon={Link2} onSelect={copyLink}>
                Copy link
              </Item>
              <Item icon={EyeOff} onSelect={onHideOutline}>
                Hide outline
              </Item>
              <DropdownMenuSeparator />
              <Item icon={Trash2} onSelect={() => onDelete(chapter)} destructive>
                Delete
              </Item>
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      )}
    </Draggable>
  );
}