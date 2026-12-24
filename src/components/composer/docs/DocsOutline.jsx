import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { List, Plus } from "lucide-react";
import OutlineChapter from "@/components/composer/docs/OutlineChapter";
import { cn } from "@/lib/utils";

// The left panel: every chapter in the book as a draggable tab, then the
// headings of the chapter being written. It sticks beside the page, so it never
// scrolls away with the manuscript.
export default function DocsOutline({
  bookId,
  chapters = [],
  activeChapterId,
  onSelectChapter,
  onAddChapter,
  onDuplicateChapter,
  onRenameChapter,
  onEmojiChapter,
  onDeleteChapter,
  onReorderChapters,
  onHideOutline,
  headings,
  onJump,
}) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    if (result.destination.index === result.source.index) return;
    onReorderChapters(result.source.index, result.destination.index);
  };

  return (
    <aside className="hidden w-[232px] shrink-0 overflow-y-auto border-r border-line bg-surface/60 px-2 py-3 md:block">
      <div className="flex items-center justify-between gap-1 px-1">
        <span className="flex items-center gap-1.5">
          <List className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Document outline ({chapters.length})
          </p>
        </span>
        <button
          type="button"
          onClick={onAddChapter}
          aria-label="Add a chapter"
          title="Add a chapter"
          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="chapters">
          {(provided) => (
            <ul
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="mt-1.5 space-y-0.5"
            >
              {chapters.map((chapter, index) => (
                <OutlineChapter
                  key={chapter.id}
                  chapter={chapter}
                  index={index}
                  active={chapter.id === activeChapterId}
                  bookId={bookId}
                  onSelect={onSelectChapter}
                  onAddChapter={onAddChapter}
                  onDuplicate={onDuplicateChapter}
                  onRename={onRenameChapter}
                  onEmoji={onEmojiChapter}
                  onDelete={onDeleteChapter}
                  onHideOutline={onHideOutline}
                />
              ))}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </DragDropContext>

      <p className="mt-3 border-t border-line px-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
        In this chapter
      </p>

      {headings.length === 0 ? (
        <p className="mt-2 px-1 text-[11px] italic leading-relaxed text-ink-muted">
          Headings that you add to the document will appear here.
        </p>
      ) : (
        <ul className="mt-1.5 space-y-0.5">
          {headings.map((heading) => (
            <li key={`${heading.at}-${heading.text}`}>
              <button
                type="button"
                onClick={() => onJump(heading)}
                className={cn(
                  "w-full truncate rounded-md px-2 py-1 text-left text-xs text-ink-muted transition-colors hover:bg-muted hover:text-ink",
                  heading.level === 1 && "font-semibold text-ink",
                  heading.level === 2 && "pl-3",
                  heading.level === 3 && "pl-5"
                )}
              >
                {heading.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}