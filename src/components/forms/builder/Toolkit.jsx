import { useState } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { Search } from "lucide-react";
import { QUESTION_GROUPS, QUESTION_TYPES, groupTone } from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

function Tool({ type, lifted }) {
  const tone = groupTone(type);
  return (
    <span className={cn("flex h-10 w-full items-center gap-2.5 rounded-xl border px-2 text-left text-[12.5px] font-medium text-ink transition", lifted ? "border-brand-violet/50 bg-surface shadow-lift" : "border-transparent hover:border-line hover:bg-canvas")}>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: `${tone}18`, color: tone }}>
        <type.icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 truncate">{type.label}</span>
    </span>
  );
}

// Every block a form can hold. Click one to add it after the selected question,
// or drag it to the exact place on the form.
export default function Toolkit({ onAdd, draggable = true }) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const shown = QUESTION_TYPES.filter((type) => !words || `${type.label} ${type.hint}`.toLowerCase().includes(words));

  const list = QUESTION_GROUPS.map((group) => {
    const types = shown.filter((type) => type.group === group.id);
    if (!types.length) return null;
    return (
      <div key={group.id} className="pb-3">
        <h3 className="px-2 pb-1 text-[11.5px] font-semibold text-ink-muted">{group.label}</h3>
        {types.map((type) =>
          draggable ? (
            <Draggable key={type.id} draggableId={`tool:${type.id}`} index={shown.indexOf(type)} disableInteractiveElementBlocking>
              {(drag, snapshot) => (
                <>
                  <button
                    type="button"
                    ref={drag.innerRef}
                    {...drag.draggableProps}
                    {...drag.dragHandleProps}
                    onClick={() => onAdd(type.id)}
                    title={type.hint}
                    style={{ ...drag.draggableProps.style, ...(snapshot.isDragging ? {} : { transform: "none" }) }}
                    className="block w-full"
                  >
                    <Tool type={type} lifted={snapshot.isDragging} />
                  </button>
                  {/* The tool stays in the list while its copy is carried to the form. */}
                  {snapshot.isDragging && <div aria-hidden="true"><Tool type={type} /></div>}
                </>
              )}
            </Draggable>
          ) : (
            <button key={type.id} type="button" onClick={() => onAdd(type.id)} className="block w-full"><Tool type={type} /></button>
          )
        )}
      </div>
    );
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3 pb-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a block" aria-label="Find a block" className="h-9 w-full rounded-xl border border-line bg-canvas pl-8 pr-2 text-[13px] text-ink outline-none focus:border-brand-violet/50" />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {draggable ? (
          <Droppable droppableId="toolkit" isDropDisabled>
            {(drop) => (
              <div ref={drop.innerRef} {...drop.droppableProps}>
                {list}
                <div className="hidden">{drop.placeholder}</div>
              </div>
            )}
          </Droppable>
        ) : (
          list
        )}
        {!shown.length && <p className="px-2 py-6 text-center text-[12.5px] text-ink-muted">Nothing matches “{query}”.</p>}
      </div>
    </div>
  );
}
