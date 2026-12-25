import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ImagePlus,
  LayoutTemplate,
  MoveRight,
  PaintBucket,
  Palette,
  Play,
  Plus,
  Trash2,
  Type,
} from "lucide-react";
import { DECK_THEMES } from "@/lib/deck-theme";
import { BACKGROUNDS, INKS, LAYOUTS, TRANSITIONS } from "@/lib/slide-options";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function ToolButton({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
        danger
          ? "text-ink-muted hover:bg-destructive/10 hover:text-destructive"
          : "text-ink-muted hover:bg-muted hover:text-ink"
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden="true" />;
}

function Field({ icon: Icon, label, children }) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      {children}
    </label>
  );
}

const selectClass =
  "h-8 rounded-lg border border-line bg-surface px-1.5 text-[11px] font-semibold text-ink";

// The slide ribbon: everything that changes the deck lives here, grouped the way
// a slide tool groups it — the slide itself, its layout, the deck's design, the
// single slide's colours, its picture, and the show.
export default function SlideToolbar({
  slide,
  deck,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
  onLayout,
  onBackground,
  onInk,
  onTransition,
  onTheme,
  onThemeEditor,
  onImage,
  onPresent,
  onExport,
}) {
  return (
    <div className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-soft">
      <div className="flex items-center gap-0.5">
        <ToolButton icon={Plus} label="New slide" onClick={onAdd} />
        <ToolButton icon={Copy} label="Duplicate slide" onClick={onDuplicate} />
        <ToolButton icon={ChevronUp} label="Move slide up" onClick={() => onMove(-1)} />
        <ToolButton icon={ChevronDown} label="Move slide down" onClick={() => onMove(1)} />
        <ToolButton icon={Trash2} label="Delete slide" onClick={onDelete} danger />
      </div>

      <Divider />

      <Field icon={LayoutTemplate} label="Slide layout">
        <select value={slide.layout || "title"} onChange={(event) => onLayout(event.target.value)} className={selectClass}>
          {LAYOUTS.map((layout) => (
            <option key={layout.id} value={layout.id}>
              {layout.label}
            </option>
          ))}
        </select>
      </Field>

      <Divider />

      <Field icon={Palette} label="Deck theme">
        <select value={deck.theme?.id || ""} onChange={(event) => onTheme(event.target.value)} className={selectClass}>
          {DECK_THEMES.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </Field>

      <button
        type="button"
        onClick={onThemeEditor}
        className="h-8 rounded-lg px-2 text-[11px] font-semibold text-brand-violet hover:bg-brand-violet/10"
      >
        Edit theme
      </button>

      <Field icon={MoveRight} label="Slide transition">
        <select
          value={deck.transition || "fade"}
          onChange={(event) => onTransition(event.target.value)}
          className={selectClass}
        >
          {TRANSITIONS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </Field>

      <Divider />

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Slide background"
            className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-ink-muted hover:bg-muted hover:text-ink"
          >
            <PaintBucket className="h-3.5 w-3.5" aria-hidden="true" />
            Background
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <div className="flex gap-1.5">
            {BACKGROUNDS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Background ${color}`}
                onClick={() => onBackground(color)}
                style={{ background: color }}
                className={cn(
                  "h-6 w-6 rounded-full border",
                  slide.background === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line"
                )}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Slide text colour"
            className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-ink-muted hover:bg-muted hover:text-ink"
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            Text colour
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <div className="flex gap-1.5">
            {INKS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Text colour ${color}`}
                onClick={() => onInk(color)}
                style={{ background: color }}
                className={cn(
                  "h-6 w-6 rounded-full border",
                  slide.color === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line"
                )}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <label
        title="Add a picture to this slide"
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-ink-muted hover:bg-muted hover:text-ink"
      >
        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
        Image
        <input type="file" accept="image/*" onChange={onImage} className="hidden" />
      </label>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onExport}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink hover:bg-muted"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export
        </button>
        <button
          type="button"
          onClick={onPresent}
          className="btn-brand inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Present
        </button>
      </div>
    </div>
  );
}