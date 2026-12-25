import { AlignCenter, AlignLeft, AlignRight, Bold, Italic } from "lucide-react";
import { CHROME_ALIGNS, CHROME_COLORS, CHROME_SIZES } from "@/lib/doc-chrome";
import { cn } from "@/lib/utils";

const ICONS = { left: AlignLeft, center: AlignCenter, right: AlignRight };

function Toggle({ label, active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors",
        active ? "bg-brand-violet/15 text-brand-violet" : "text-ink-muted hover:bg-muted hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden="true" />;

// Formatting for the header or footer text: weight, slant, size, colour and
// alignment. It edits the draft, so the gallery above previews it live.
export default function ChromeFormat({ prefix, draft, set, label }) {
  const value = (key) => draft[`${prefix}${key}`];
  const put = (key, next) => set({ [`${prefix}${key}`]: next });

  return (
    <div>
      <p className={label}>Formatting</p>
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line px-2 py-1.5">
        <Toggle label="Bold" active={Boolean(value("Bold"))} onClick={() => put("Bold", !value("Bold"))}>
          <Bold className="h-3.5 w-3.5" aria-hidden="true" />
        </Toggle>
        <Toggle label="Italic" active={Boolean(value("Italic"))} onClick={() => put("Italic", !value("Italic"))}>
          <Italic className="h-3.5 w-3.5" aria-hidden="true" />
        </Toggle>

        <Divider />

        <select
          aria-label="Text size"
          value={Number(value("Size")) || 10}
          onChange={(event) => put("Size", Number(event.target.value))}
          className="h-7 shrink-0 rounded-md border border-line bg-surface px-1 text-[11px] font-medium text-ink outline-none"
        >
          {CHROME_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} pt
            </option>
          ))}
        </select>

        <Divider />

        {CHROME_ALIGNS.map((align) => {
          const Icon = ICONS[align.id];
          return (
            <Toggle
              key={align.id}
              label={`Align ${align.label.toLowerCase()}`}
              active={(value("Align") || "") === align.id}
              onClick={() => put("Align", align.id)}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </Toggle>
          );
        })}

        <Divider />

        {CHROME_COLORS.map((color) => (
          <button
            key={color || "auto"}
            type="button"
            onClick={() => put("Color", color)}
            aria-label={color ? `Text colour ${color}` : "Default text colour"}
            title={color || "Default colour"}
            style={color ? { background: color } : undefined}
            className={cn(
              "h-5 w-5 shrink-0 rounded-full border",
              (value("Color") || "") === color ? "border-brand-violet ring-2 ring-brand-violet/30" : "border-line",
              !color && "border-dashed bg-surface"
            )}
          />
        ))}
      </div>
    </div>
  );
}