import { Check } from "lucide-react";
import { PictureField, Section, Segmented, SelectField, Toggle } from "@/components/forms/builder/controls";
import { ACCENTS, BACKDROPS, FONTS, accentOf } from "@/components/forms/form-schema";
import { cn } from "@/lib/utils";

// How the shared form looks. Each choice shows on the form beside it at once.
export default function DesignPanel({ schema, setSettings }) {
  const settings = schema.settings || {};
  const accent = accentOf(schema);
  return (
    <div>
      <Section title="Colour">
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((option) => (
            <button key={option.id} type="button" onClick={() => setSettings({ accent: option.id })} aria-label={option.label} aria-pressed={accent.id === option.id} title={option.label} className="grid h-8 w-8 place-items-center rounded-full ring-offset-2 ring-offset-surface transition hover:scale-105 aria-pressed:ring-2 aria-pressed:ring-ink/30" style={{ backgroundColor: option.value }}>
              {accent.id === option.id && <Check className="h-4 w-4 text-white" aria-hidden="true" />}
            </button>
          ))}
          <label className={cn("relative grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full ring-offset-2 ring-offset-surface", accent.id === "custom" && "ring-2 ring-ink/30")} title="Your own colour" style={{ background: accent.id === "custom" ? accent.value : "conic-gradient(#e11d48,#f59e0b,#10b981,#3b82f6,#8b5cf6,#e11d48)" }}>
            <input type="color" aria-label="Your own colour" value={settings.customAccent || "#6D4AFF"} onChange={(event) => setSettings({ accent: "custom", customAccent: event.target.value }, "customAccent")} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
      </Section>
      <Section title="Background">
        <div className="grid grid-cols-4 gap-2">
          {BACKDROPS.map((option) => {
            const on = (settings.backdrop || "plain") === option.id;
            return (
              <button key={option.id} type="button" onClick={() => setSettings({ backdrop: option.id })} aria-pressed={on} className="text-center">
                <span className={cn("block h-11 rounded-xl border", on ? "border-brand-violet ring-2 ring-brand-violet/25" : "border-line")} style={{ background: option.css || accent.soft }} />
                <span className="mt-1 block text-[11.5px] text-ink-muted">{option.label}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Header">
        <PictureField label="Cover picture" value={settings.cover} onChange={(cover) => setSettings({ cover })} />
        <PictureField label="Logo" value={settings.logo} onChange={(logo) => setSettings({ logo })} />
        <p className="text-[12px] text-ink-muted">Pictures on a form are public: anyone with the link can see them.</p>
      </Section>
      <Section title="Type and shape">
        <SelectField label="Font" value={settings.font || "inter"} onChange={(font) => setSettings({ font })} options={FONTS} />
        <Segmented label="Corners" value={settings.corners || "soft"} onChange={(corners) => setSettings({ corners })} options={[{ id: "square", label: "Square" }, { id: "soft", label: "Soft" }, { id: "round", label: "Round" }]} />
      </Section>
      <Section title="Flow">
        <Segmented label="Show questions" value={settings.layout || "page"} onChange={(layout) => setSettings({ layout })} options={[{ id: "page", label: "All together" }, { id: "steps", label: "One at a time" }]} />
        <Toggle label="Progress bar" hint="On forms with more than one page" checked={settings.progress !== false} onChange={(progress) => setSettings({ progress })} />
        <Toggle label="Number the questions" checked={settings.numbers} onChange={(numbers) => setSettings({ numbers })} />
      </Section>
    </div>
  );
}
