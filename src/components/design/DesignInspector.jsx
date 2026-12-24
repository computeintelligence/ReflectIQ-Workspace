import { useRef, useState } from "react";
import { Download, Loader2, Save, Sparkles, Trash2, Upload } from "lucide-react";
import { FONT_CHOICES } from "@/lib/design-presets";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function Slider({ id, label, value, min, max, step, suffix, onChange }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[11px] font-semibold text-ink-muted">
          {label}
        </Label>
        <span className="text-[11px] tabular-nums text-ink-muted">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-7 w-full cursor-pointer accent-brand-violet"
      />
    </div>
  );
}

export default function DesignInspector({
  design,
  onChange,
  onSave,
  saving,
  dirty,
  onExport,
  exporting,
  onUseAsCover,
  covering,
  onGenerateBackground,
  bgBusy,
  bgError,
  promptSeed,
}) {
  const [prompt, setPrompt] = useState(promptSeed || "");
  const fileRef = useRef(null);

  return (
    <aside className="space-y-3">
      <section className="rounded-[20px] border border-line bg-surface p-3 shadow-soft">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            onClick={onSave}
            disabled={saving || !dirty}
            className="btn-brand h-10 rounded-xl px-3 text-xs font-semibold"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {dirty ? "Save design" : "Saved"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onExport}
            disabled={exporting}
            className="h-10 rounded-xl border-line bg-surface px-3 text-xs font-semibold text-ink"
          >
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Export PNG
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onUseAsCover}
            disabled={covering}
            className="h-9 rounded-lg px-3 text-[11px] font-semibold text-ink-muted hover:bg-muted hover:text-ink"
          >
            {covering ? (
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            )}
            Use as book cover
          </Button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-[20px] border border-line bg-surface p-3 shadow-soft">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Copy</h2>
        <div className="space-y-1">
          <Label htmlFor="design-headline" className="text-[11px] font-semibold text-ink-muted">
            Headline
          </Label>
          <Textarea
            id="design-headline"
            value={design.headline}
            onChange={(event) => onChange({ headline: event.target.value })}
            rows={2}
            maxLength={120}
            className="rounded-xl border-line bg-canvas text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="design-subhead" className="text-[11px] font-semibold text-ink-muted">
            Subhead
          </Label>
          <Textarea
            id="design-subhead"
            value={design.subhead}
            onChange={(event) => onChange({ subhead: event.target.value })}
            rows={2}
            maxLength={200}
            className="rounded-xl border-line bg-canvas text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="design-author" className="text-[11px] font-semibold text-ink-muted">
            Author line
          </Label>
          <Input
            id="design-author"
            value={design.author}
            onChange={(event) => onChange({ author: event.target.value })}
            maxLength={80}
            className="h-10 rounded-xl border-line bg-canvas text-sm"
          />
        </div>
      </section>

      <section className="space-y-2.5 rounded-[20px] border border-line bg-surface p-3 shadow-soft">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Typography</h2>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="design-font" className="text-[11px] font-semibold text-ink-muted">
            Typeface
          </Label>
          <select
            id="design-font"
            value={design.font}
            onChange={(event) => onChange({ font: event.target.value })}
            className="h-9 rounded-lg border border-line bg-canvas px-2 text-xs text-ink"
          >
            {FONT_CHOICES.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label className="text-[11px] font-semibold text-ink-muted">Alignment</Label>
          <div className="inline-flex rounded-lg border border-line p-0.5">
            {["left", "center"].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ align: value })}
                aria-pressed={design.align === value}
                className={cn(
                  "h-7 rounded-md px-2.5 text-[11px] font-semibold capitalize transition-colors",
                  design.align === value ? "bg-brand-violet/10 text-brand-violet" : "text-ink-muted hover:text-ink"
                )}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <Slider
          id="design-scale"
          label="Text size"
          value={design.scale}
          min={0.7}
          max={1.6}
          step={0.05}
          suffix="×"
          onChange={(value) => onChange({ scale: value })}
        />

        <Slider
          id="design-tracking"
          label="Letter spacing"
          value={design.tracking}
          min={0}
          max={0.2}
          step={0.01}
          suffix=" em"
          onChange={(value) => onChange({ tracking: value })}
        />

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="design-uppercase" className="text-[11px] font-semibold text-ink-muted">
            Uppercase headline
          </Label>
          <Switch
            id="design-uppercase"
            checked={Boolean(design.uppercase)}
            onCheckedChange={(checked) => onChange({ uppercase: checked })}
          />
        </div>
      </section>

      <section className="space-y-2.5 rounded-[20px] border border-line bg-surface p-3 shadow-soft">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Background</h2>

        <Slider
          id="design-scrim"
          label="Darken image"
          value={design.scrim}
          min={0}
          max={0.85}
          step={0.05}
          suffix=""
          onChange={(value) => onChange({ scrim: value })}
        />

        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          rows={2}
          maxLength={400}
          placeholder="A stormy coastline at dusk, cinematic"
          aria-label="Describe the background image"
          className="rounded-xl border-line bg-canvas text-sm"
        />

        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            onClick={() => onGenerateBackground(prompt)}
            disabled={bgBusy || prompt.trim().length < 8}
            className="h-9 rounded-lg bg-brand-violet/10 px-3 text-xs font-semibold text-brand-violet hover:bg-brand-violet/15"
          >
            {bgBusy ? (
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {bgBusy ? "Painting…" : "Generate with AI"}
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onChange({ backgroundFile: file });
              event.target.value = "";
            }}
          />
          <div className="flex gap-1.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              className="h-9 flex-1 rounded-lg border-line bg-surface px-2 text-[11px] font-semibold text-ink"
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Upload
            </Button>
            {design.background_url && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onChange({ background_url: "", scrim: 0 })}
                aria-label="Remove the background image"
                className="h-9 rounded-lg border-line bg-surface px-2 text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {bgError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-2 text-[11px] text-destructive">
            {bgError}
          </p>
        )}
      </section>
    </aside>
  );
}