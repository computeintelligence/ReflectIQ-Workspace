import { useState } from "react";
import { Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ROWS = 6;
const COLS = 8;

const STYLES = [
  { id: "grid", label: "Grid" },
  { id: "header", label: "Header band" },
  { id: "striped", label: "Striped" },
  { id: "minimal", label: "Minimal" },
];

// The HTML a chosen table inserts: real cells you type straight into. The style
// rides along in the chapter's Markdown, so the table looks the same next time.
export function tableMarkup(rows, cols, style) {
  const head = Array.from({ length: cols }, (_, column) => `<th>Column ${column + 1}</th>`).join("");
  const body = Array.from({ length: Math.max(rows - 1, 0) }, () =>
    `<tr>${Array.from({ length: cols }, () => "<td><br></td>").join("")}</tr>`
  ).join("");
  return `<table data-style="${style}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table><p><br></p>`;
}

export default function TablePicker({ open, onClose, onInsert }) {
  const [picked, setPicked] = useState({ rows: 3, cols: 3 });
  const [hover, setHover] = useState(null);
  const [style, setStyle] = useState("grid");

  const shown = hover || picked;

  const insert = () => {
    onInsert(tableMarkup(shown.rows, shown.cols, style));
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="rounded-[24px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Insert a table</DialogTitle>
          <DialogDescription>
            Pick a size, then type in the cells. Tab moves to the next one.
          </DialogDescription>
        </DialogHeader>

        <div>
          <p className="text-xs font-semibold text-ink-muted">
            {shown.cols} columns × {shown.rows} rows
          </p>
          <div
            className="mt-2 grid w-fit gap-1"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
            onMouseLeave={() => setHover(null)}
          >
            {Array.from({ length: ROWS * COLS }, (_, index) => {
              const row = Math.floor(index / COLS) + 1;
              const column = (index % COLS) + 1;
              const lit = row <= shown.rows && column <= shown.cols;
              return (
                <button
                  key={index}
                  type="button"
                  onMouseEnter={() => setHover({ rows: row, cols: column })}
                  onClick={() => setPicked({ rows: row, cols: column })}
                  aria-label={`${column} columns by ${row} rows`}
                  className={cn(
                    "h-5 w-5 rounded-[3px] border transition-colors",
                    lit
                      ? "border-brand-violet bg-brand-violet/20"
                      : "border-line bg-surface hover:border-brand-violet/50"
                  )}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-ink-muted">Table style</p>
          <div className="grid grid-cols-2 gap-1.5">
            {STYLES.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setStyle(option.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                  style === option.id
                    ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
                    : "border-line bg-surface text-ink hover:bg-muted"
                )}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          onClick={insert}
          className="btn-brand h-11 w-full rounded-full px-4 text-sm font-semibold"
        >
          Insert table
        </Button>
      </DialogContent>
    </Dialog>
  );
}