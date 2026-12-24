import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import {
  FONTS,
  OPENERS,
  PAGE_NUMBERS,
  PAGE_SIZES,
  RUNNING_HEADS,
  TEMPLATES,
  resolveLayout,
} from "@/lib/layout-templates";
import { cn } from "@/lib/utils";
import PagePreview from "@/components/design/PagePreview";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

function RangeControl({ id, label, value, min, max, step, suffix, onChange }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold text-ink-muted">
          {label}
        </Label>
        <span className="text-xs tabular-nums text-ink-muted">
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
        className="h-8 w-full cursor-pointer accent-brand-violet"
      />
    </div>
  );
}

export default function LayoutPanel({ book, onSaved }) {
  const [layout, setLayout] = useState(() => resolveLayout(book));
  const [saving, setSaving] = useState(false);

  const update = (patch) => setLayout((prev) => ({ ...prev, ...patch }));
  const saved = resolveLayout(book);
  const dirty = Object.keys({ ...layout, ...saved }).some((key) => layout[key] !== saved[key]);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await backend.entities.Book.update(book.id, { layout });
      onSaved(updated);
      toast.success("Page layout saved");
    } catch (error) {
      toast.error(error?.message || "We couldn't save the layout.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)] lg:items-start">
      <div className="space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-ink">Templates</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            A template sets the page, type and chapter opener for the printed book and the EPUB.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TEMPLATES.map((template) => {
              const active = layout.template === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setLayout({ ...template.settings, template: template.id })}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border p-2 text-left transition-colors",
                    active ? "border-brand-violet bg-brand-violet/5" : "border-line hover:border-brand-violet/40"
                  )}
                >
                  <PagePreview layout={template.settings} className="aspect-[2/3] w-full" />
                  <span className="mt-1.5 block text-xs font-semibold text-ink">{template.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            {TEMPLATES.find((item) => item.id === layout.template)?.description ||
              "A custom layout — adjust the settings below."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="layout-page" className="text-xs font-semibold text-ink-muted">
              Page size
            </Label>
            <Select value={layout.page} onValueChange={(value) => update({ page: value })}>
              <SelectTrigger id="layout-page" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PAGE_SIZES).map(([key, size]) => (
                  <SelectItem key={key} value={key}>
                    {size.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <RangeControl
            id="layout-margin"
            label="Margin"
            value={layout.margin}
            min={10}
            max={32}
            step={1}
            suffix=" mm"
            onChange={(value) => update({ margin: value })}
          />

          <div className="space-y-2">
            <Label htmlFor="layout-body-font" className="text-xs font-semibold text-ink-muted">
              Body typeface
            </Label>
            <Select value={layout.bodyFont} onValueChange={(value) => update({ bodyFont: value })}>
              <SelectTrigger id="layout-body-font" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FONTS).map(([key, font]) => (
                  <SelectItem key={key} value={key}>
                    {font.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="layout-heading-font" className="text-xs font-semibold text-ink-muted">
              Heading typeface
            </Label>
            <Select value={layout.headingFont} onValueChange={(value) => update({ headingFont: value })}>
              <SelectTrigger id="layout-heading-font" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FONTS).map(([key, font]) => (
                  <SelectItem key={key} value={key}>
                    {font.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <RangeControl
            id="layout-size"
            label="Body size"
            value={layout.bodySize}
            min={9}
            max={18}
            step={0.5}
            suffix=" pt"
            onChange={(value) => update({ bodySize: value })}
          />

          <RangeControl
            id="layout-leading"
            label="Line height"
            value={layout.lineHeight}
            min={1.2}
            max={2.2}
            step={0.05}
            onChange={(value) => update({ lineHeight: value })}
          />

          <RangeControl
            id="layout-indent"
            label="Paragraph indent"
            value={layout.indent}
            min={0}
            max={2.5}
            step={0.1}
            suffix=" em"
            onChange={(value) => update({ indent: value })}
          />

          <RangeControl
            id="layout-spacing"
            label="Space between paragraphs"
            value={layout.spacing}
            min={0}
            max={1.5}
            step={0.1}
            suffix=" em"
            onChange={(value) => update({ spacing: value })}
          />

          <div className="space-y-2">
            <Label htmlFor="layout-opener" className="text-xs font-semibold text-ink-muted">
              Chapter opener
            </Label>
            <Select value={layout.opener} onValueChange={(value) => update({ opener: value })}>
              <SelectTrigger id="layout-opener" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPENERS.map((opener) => (
                  <SelectItem key={opener.value} value={opener.value}>
                    {opener.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="layout-page-numbers" className="text-xs font-semibold text-ink-muted">
              Page numbers
            </Label>
            <Select value={layout.pageNumbers} onValueChange={(value) => update({ pageNumbers: value })}>
              <SelectTrigger id="layout-page-numbers" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_NUMBERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="layout-running-head" className="text-xs font-semibold text-ink-muted">
              Running head
            </Label>
            <Select value={layout.runningHead} onValueChange={(value) => update({ runningHead: value })}>
              <SelectTrigger id="layout-running-head" className="h-11 rounded-xl border-line bg-canvas text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RUNNING_HEADS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
            <Label htmlFor="layout-justify" className="text-xs font-semibold text-ink-muted">
              Justify text
            </Label>
            <Switch
              id="layout-justify"
              checked={Boolean(layout.justify)}
              onCheckedChange={(checked) => update({ justify: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
            <Label htmlFor="layout-dropcap" className="text-xs font-semibold text-ink-muted">
              Drop cap
            </Label>
            <Switch
              id="layout-dropcap"
              checked={Boolean(layout.dropCap)}
              onCheckedChange={(checked) => update({ dropCap: checked })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Save layout
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-xl border-line px-4 text-sm font-semibold text-ink"
          >
            <Link to="/print/$bookId" params={{ bookId: book.id }}>
              <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
              Preview the printed page
            </Link>
          </Button>
        </div>
      </div>

      <div className="space-y-2 lg:sticky lg:top-4">
        <PagePreview layout={layout} book={book} className="aspect-[2/3] w-full max-w-[240px]" />
        <p className="text-xs leading-relaxed text-ink-muted">
          Live preview. Saving applies this layout to the print/PDF view and the EPUB export.
        </p>
      </div>
    </div>
  );
}