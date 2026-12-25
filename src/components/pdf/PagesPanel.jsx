import { memo, useEffect, useRef, useState } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { Copy, FileDown, FilePlus2, FileStack, MoreVertical, RotateCw, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const WIDTH = 116;

const Thumb = memo(function Thumb({ doc, index, size, stamp }) {
  const canvas = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "400px 0px" });
    watcher.observe(canvas.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return undefined;
    // After the page itself, so typing never waits on a thumbnail.
    const timer = setTimeout(() => {
      if (!doc.doc || !canvas.current || index >= doc.count) return;
      const drawn = doc.render(index, (WIDTH * 2) / size.width);
      canvas.current.width = drawn.width;
      canvas.current.height = drawn.height;
      canvas.current.getContext("2d").putImageData(new ImageData(drawn.data, drawn.width, drawn.height), 0, 0);
    }, 120);
    return () => clearTimeout(timer);
  }, [doc, index, near, stamp, size.width]);
  return <canvas ref={canvas} aria-hidden="true" className="block bg-white" style={{ width: WIDTH, height: Math.min((WIDTH * size.height) / size.width, 220) }} />;
});

export default function PagesPanel({ doc, sizes, version, current, onGo, onAct }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="grid gap-1.5 border-b border-line p-2.5">
        <button type="button" onClick={() => onAct("blank", current)} className="inline-flex h-9 items-center gap-2 rounded-lg px-2 text-[13px] font-medium text-ink hover:bg-canvas"><FilePlus2 className="h-4 w-4 text-brand-violet" aria-hidden="true" />Add blank page</button>
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-[13px] font-medium text-ink hover:bg-canvas">
          <FileStack className="h-4 w-4 text-brand-violet" aria-hidden="true" />Add another PDF
          <input type="file" accept="application/pdf,.pdf" onChange={(event) => { onAct("merge", current, event.target.files?.[0]); event.target.value = ""; }} className="sr-only" />
        </label>
      </div>
      <DragDropContext onDragEnd={({ source, destination }) => destination && destination.index !== source.index && onAct("move", source.index, destination.index)}>
        <Droppable droppableId="pages">
          {(drop) => (
            <ol ref={drop.innerRef} {...drop.droppableProps} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
              {sizes.map((size, index) => (
                <Draggable key={`${version.all}-${index}`} draggableId={`page-${index}`} index={index} disableInteractiveElementBlocking>
                  {(drag, shot) => (
                    <li ref={drag.innerRef} {...drag.draggableProps} className="relative mb-3 flex flex-col items-center">
                      <button type="button" {...drag.dragHandleProps} onClick={() => onGo(index)} aria-current={current === index ? "page" : undefined} aria-label={`Go to page ${index + 1}`} className={cn("overflow-hidden rounded-md border-2 transition-shadow", current === index ? "border-brand-violet" : "border-line hover:border-brand-violet/40", shot.isDragging && "shadow-lift")}>
                        <Thumb doc={doc} index={index} size={size} stamp={`${version.all}-${version.pages[index] || 0}`} />
                      </button>
                      <div className="mt-1 flex items-center gap-1">
                        <span className="text-[12px] tabular-nums text-ink-muted">{index + 1}</span>
                        <DropdownMenu>
                          <DropdownMenuTrigger aria-label={`Page ${index + 1} actions`} className="grid h-7 w-7 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink"><MoreVertical className="h-3.5 w-3.5" aria-hidden="true" /></DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-48 rounded-xl">
                            <DropdownMenuItem onSelect={() => onAct("rotate", index)}><RotateCw className="mr-2 h-4 w-4" />Rotate</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onAct("duplicate", index)}><Copy className="mr-2 h-4 w-4" />Duplicate</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onAct("extract", index)}><FileDown className="mr-2 h-4 w-4" />Save as its own PDF</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem disabled={sizes.length < 2} onSelect={() => onAct("delete", index)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </li>
                  )}
                </Draggable>
              ))}
              {drop.placeholder}
            </ol>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}
