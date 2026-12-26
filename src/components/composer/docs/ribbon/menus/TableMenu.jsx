import { useState } from "react";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RibbonPanelTitle } from "../RibbonParts";

const COLUMNS = 10;
const ROWS = 8;

const ITEMS = [
  { id: "custom", label: "Insert custom table" },
  { id: "convert", label: "Convert selected text to table" },
  { id: "erase", label: "Delete this table" },
];

// Insert › Table: the size grid with its running count, then the table actions.
export default function TableMenu({ onPick, onAction }) {
  const [hover, setHover] = useState(null);
  const shown = hover || { rows: 0, cols: 0 };

  return (
    <div className="py-1">
      <RibbonPanelTitle className="pb-1.5 text-center tabular-nums">
        {`${shown.cols} x ${shown.rows}`}
      </RibbonPanelTitle>

      <div className="px-2.5" onMouseLeave={() => setHover(null)}>
        <div className="grid grid-cols-10 gap-[3px]">
          {Array.from({ length: ROWS }).map((_, row) =>
            Array.from({ length: COLUMNS }).map((__, col) => {
              const active = row < shown.rows && col < shown.cols;
              return (
                <DropdownMenuItem key={`${row}-${col}`} asChild onSelect={() => onPick(row + 1, col + 1)}>
                <button
                  type="button"
                  aria-label={`${col + 1} columns by ${row + 1} rows`}
                  onMouseEnter={() => setHover({ rows: row + 1, cols: col + 1 })}
                  onFocus={() => setHover({ rows: row + 1, cols: col + 1 })}
                  className={`h-[15px] w-[15px] rounded-[1px] border p-0 transition-colors ${
                    active ? "border-[#3572B0] bg-[#D6E7F7]" : "border-[#D1D1D1] bg-white hover:border-[#3572B0]"
                  }`}
                />
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </div>

      <DropdownMenuSeparator className="my-1.5 bg-[#E4E4E4]" />

      {ITEMS.map((item) => (
        <DropdownMenuItem
          key={item.id}
          onSelect={() => onAction(item.id)}
          className="rounded-none px-3 py-[5px] text-[12px] text-[#333] focus:bg-[#F0F0F0]"
        >
          {item.label}
        </DropdownMenuItem>
      ))}
    </div>
  );
}
