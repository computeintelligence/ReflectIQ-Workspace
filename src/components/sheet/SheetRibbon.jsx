import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Italic,
  PaintBucket,
  Sigma,
  Type,
  Underline,
} from "lucide-react";
import { FORMATS } from "@/lib/sheet";
import { cn } from "@/lib/utils";

const FONTS = ["DM Sans", "Arial", "Georgia", "Courier New", "Verdana", "Trebuchet MS"];
const SIZES = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32];

function Btn({ label, active, onClick, children, className }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ? true : undefined}
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-muted hover:text-ink",
        active && "bg-brand-violet/10 text-brand-violet",
        className
      )}
    >
      {children}
    </button>
  );
}

function TextBtn({ children, onClick, label }) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className="h-7 rounded-md px-1.5 text-[10px] font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
    >
      {children}
    </button>
  );
}

function Group({ label, children }) {
  return (
    <div className="flex max-w-full shrink-0 flex-col gap-0.5 border-r border-line px-1.5">
      <div className="flex items-center gap-0.5">{children}</div>
      <span className="text-center text-[9px] font-medium uppercase tracking-wider text-ink-muted">{label}</span>
    </div>
  );
}

// The spreadsheet ribbon: font, alignment, number formats, cells and formulas.
export default function SheetRibbon({ onCommand, style = {}, format }) {
  const setStyle = (key, value) => onCommand("style", { key, value });

  return (
    <div className="flex flex-wrap content-start items-stretch border-b border-line bg-surface px-1 py-1">
      <Group label="Clipboard">
        <Btn label="Copy" onClick={() => onCommand("copy")}>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <TextBtn label="Paste from clipboard" onClick={() => onCommand("paste")}>
          Paste
        </TextBtn>
      </Group>

      <Group label="Font">
        <select
          value={style.font || "DM Sans"}
          onChange={(event) => setStyle("font", event.target.value)}
          aria-label="Font"
          className="h-7 w-24 rounded-md border border-line bg-surface px-1 text-[11px] text-ink"
        >
          {FONTS.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
        <select
          value={style.size || 11}
          onChange={(event) => setStyle("size", Number(event.target.value))}
          aria-label="Font size"
          className="h-7 w-12 rounded-md border border-line bg-surface px-1 text-[11px] text-ink"
        >
          {SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <Btn label="Bold" active={style.b} onClick={() => onCommand("toggle", "b")}>
          <Bold className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <Btn label="Italic" active={style.i} onClick={() => onCommand("toggle", "i")}>
          <Italic className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <Btn label="Underline" active={style.u} onClick={() => onCommand("toggle", "u")}>
          <Underline className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <label
          title="Text colour"
          className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-muted hover:text-ink"
        >
          <Type className="h-3.5 w-3.5" aria-hidden="true" />
          <span
            className="absolute bottom-0.5 h-[3px] w-3.5 rounded-full"
            style={{ background: style.color || "#1a1a1f" }}
          />
          <input
            type="color"
            value={style.color || "#1a1a1f"}
            onChange={(event) => setStyle("color", event.target.value)}
            aria-label="Text colour"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        <label
          title="Fill colour"
          className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-muted hover:text-ink"
        >
          <PaintBucket className="h-3.5 w-3.5" aria-hidden="true" />
          <span
            className="absolute bottom-0.5 h-[3px] w-3.5 rounded-full"
            style={{ background: style.bg || "#ffffff" }}
          />
          <input
            type="color"
            value={style.bg || "#ffffff"}
            onChange={(event) => setStyle("bg", event.target.value)}
            aria-label="Fill colour"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </Group>

      <Group label="Alignment">
        <Btn label="Align left" active={style.align === "left"} onClick={() => setStyle("align", "left")}>
          <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <Btn label="Align centre" active={style.align === "center"} onClick={() => setStyle("align", "center")}>
          <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <Btn label="Align right" active={style.align === "right"} onClick={() => setStyle("align", "right")}>
          <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
      </Group>

      <Group label="Number">
        <select
          value={format || "general"}
          onChange={(event) => onCommand("format", event.target.value)}
          aria-label="Number format"
          className="h-7 w-24 rounded-md border border-line bg-surface px-1 text-[11px] text-ink"
        >
          {FORMATS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <TextBtn label="Clear formatting" onClick={() => onCommand("clearStyle")}>
          Clear
        </TextBtn>
      </Group>

      <Group label="Cells">
        <TextBtn label="Insert row above" onClick={() => onCommand("insertRow", "above")}>
          Row ↑
        </TextBtn>
        <TextBtn label="Insert row below" onClick={() => onCommand("insertRow", "below")}>
          Row ↓
        </TextBtn>
        <TextBtn label="Insert column left" onClick={() => onCommand("insertCol", "left")}>
          Col ←
        </TextBtn>
        <TextBtn label="Insert column right" onClick={() => onCommand("insertCol", "right")}>
          Col →
        </TextBtn>
        <TextBtn label="Delete row" onClick={() => onCommand("deleteRow")}>
          −Row
        </TextBtn>
        <TextBtn label="Delete column" onClick={() => onCommand("deleteCol")}>
          −Col
        </TextBtn>
        <TextBtn label="Clear the selected cells" onClick={() => onCommand("clear")}>
          Clear
        </TextBtn>
      </Group>

      <Group label="Formulas">
        <Btn label="Sum the selected column" onClick={() => onCommand("autoSum", "SUM")}>
          <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
        </Btn>
        <TextBtn label="Average the selected cells" onClick={() => onCommand("autoSum", "AVERAGE")}>
          Average
        </TextBtn>
        <TextBtn label="Count the selected numbers" onClick={() => onCommand("autoSum", "COUNT")}>
          Count
        </TextBtn>
      </Group>
    </div>
  );
}