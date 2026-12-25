import { useEffect, useRef, useState } from "react";
import { colName, refOf } from "@/lib/sheet";
import { cn } from "@/lib/utils";

// The grid itself: sticky headers, a drag selection, and one editable cell.
export default function SheetGrid({
  sheet,
  computed,
  sel,
  onSelect,
  editing,
  flags,
  onStartEdit,
  onEditValue,
  onCommitEdit,
  onCancelEdit,
  onClear,
  onCopy,
  onPaste,
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing?.r, editing?.c]);

  useEffect(() => {
    if (!dragging) return undefined;
    const stop = () => setDragging(false);
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, [dragging]);

  const rows = Array.from({ length: sheet.rows }, (_, index) => index);
  const cols = Array.from({ length: sheet.cols }, (_, index) => index);
  const top = Math.min(sel.r, sel.r2);
  const bottom = Math.max(sel.r, sel.r2);
  const left = Math.min(sel.c, sel.c2);
  const right = Math.max(sel.c, sel.c2);

  const move = (dRow, dCol, extend) => {
    const row = Math.min(sheet.rows - 1, Math.max(0, sel.r2 + dRow));
    const col = Math.min(sheet.cols - 1, Math.max(0, sel.c2 + dCol));
    onSelect(row, col, extend);
  };

  const handleKey = (event) => {
    if (editing) return;
    const { key, shiftKey, ctrlKey, metaKey } = event;
    if (key === "ArrowDown") {
      event.preventDefault();
      move(1, 0, shiftKey);
    } else if (key === "ArrowUp") {
      event.preventDefault();
      move(-1, 0, shiftKey);
    } else if (key === "ArrowRight" || key === "Tab") {
      event.preventDefault();
      move(0, 1, false);
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      move(0, -1, shiftKey);
    } else if (key === "Enter") {
      event.preventDefault();
      onStartEdit(sel.r2, sel.c2);
    } else if (key === "F2") {
      event.preventDefault();
      onStartEdit(sel.r2, sel.c2);
    } else if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      onClear();
    } else if (key.length === 1 && !ctrlKey && !metaKey) {
      event.preventDefault();
      onStartEdit(sel.r2, sel.c2, key);
    }
  };

  const handleEditKey = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onCommitEdit(1, 0);
    } else if (event.key === "Tab") {
      event.preventDefault();
      onCommitEdit(0, 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancelEdit();
    }
  };

  return (
    <div
      tabIndex={0}
      role="grid"
      aria-label={`${sheet.name} grid`}
      onKeyDown={handleKey}
      onCopy={onCopy}
      onPaste={onPaste}
      onMouseDown={(event) => {
        if (!editing) event.currentTarget.focus();
      }}
      className="max-h-[calc(100svh-21rem)] min-h-[420px] overflow-auto bg-surface focus:outline-none"
    >
      <table className="border-separate border-spacing-0 text-[11px]">
        <thead>
          <tr>
            <th className="sticky left-0 top-0 z-30 h-7 w-10 border-b border-r border-line bg-muted" />
            {cols.map((col) => (
              <th
                key={col}
                scope="col"
                style={{ width: 96, minWidth: 96, maxWidth: 96 }}
                className={cn(
                  "sticky top-0 z-20 h-7 border-b border-r border-line text-[10px] font-semibold",
                  col >= left && col <= right ? "bg-brand-violet/10 text-brand-violet" : "bg-muted text-ink-muted"
                )}
              >
                {colName(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th
                scope="row"
                className={cn(
                  "sticky left-0 z-10 h-7 w-10 border-b border-r border-line text-[10px] font-medium",
                  row >= top && row <= bottom ? "bg-brand-violet/10 text-brand-violet" : "bg-muted text-ink-muted"
                )}
              >
                {row + 1}
              </th>
              {cols.map((col) => {
                const key = refOf(row, col);
                const cell = sheet.cells[key];
                const cellStyle = cell?.s || {};
                const value = computed.values[key];
                const numeric = typeof value === "number";
                const inRange = row >= top && row <= bottom && col >= left && col <= right;
                const focused = row === sel.r2 && col === sel.c2;
                const isEditing = Boolean(editing) && editing.r === row && editing.c === col;

                return (
                  <td
                    key={col}
                    title={flags?.has(key) ? "Flagged — open Proofread for the fix" : undefined}
                    onMouseDown={(event) => {
                      if (event.shiftKey) {
                        onSelect(row, col, true);
                      } else {
                        onSelect(row, col, false);
                        setDragging(true);
                      }
                    }}
                    onMouseEnter={() => {
                      if (dragging) onSelect(row, col, true);
                    }}
                    onDoubleClick={() => onStartEdit(row, col)}
                    style={{
                      width: 96,
                      minWidth: 96,
                      maxWidth: 96,
                      height: 28,
                      background: cellStyle.bg || undefined,
                      color: cellStyle.color || undefined,
                      fontWeight: cellStyle.b ? 600 : undefined,
                      fontStyle: cellStyle.i ? "italic" : undefined,
                      textDecoration: cellStyle.u ? "underline" : undefined,
                      fontSize: cellStyle.size ? `${cellStyle.size}px` : undefined,
                      fontFamily: cellStyle.font || undefined,
                      textAlign: cellStyle.align || (numeric ? "right" : "left"),
                    }}
                    className={cn(
                      "relative cursor-cell overflow-hidden border-b border-r border-line px-1.5 align-middle",
                      inRange && !cellStyle.bg && "bg-brand-violet/[0.06]",
                      flags?.has(key) && "bg-destructive/[0.07]",
                      focused && "z-[1] outline outline-2 -outline-offset-1 outline-brand-violet"
                    )}
                  >
                    {flags?.has(key) && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 top-0 h-0 w-0 border-l-[6px] border-t-[6px] border-l-transparent border-t-destructive"
                      />
                    )}
                    {isEditing ? (
                      <input
                        ref={inputRef}
                        value={editing.value}
                        onChange={(event) => onEditValue(event.target.value)}
                        onKeyDown={handleEditKey}
                        onBlur={() => onCommitEdit(0, 0)}
                        spellCheck={false}
                        aria-label={`Cell ${key}`}
                        className="absolute inset-0 z-20 h-full w-full border-2 border-brand-violet bg-surface px-1 text-[11px] text-ink outline-none"
                        style={{
                          textAlign: cellStyle.align || (numeric ? "right" : "left"),
                          fontWeight: cellStyle.b ? 600 : undefined,
                        }}
                      />
                    ) : (
                      <span className="block truncate">{computed.display[key] || ""}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}