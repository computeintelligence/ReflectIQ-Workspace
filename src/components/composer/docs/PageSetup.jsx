import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import ChromeFormat from "@/components/composer/docs/ChromeFormat";
import ChromeGallery from "@/components/composer/docs/ChromeGallery";
import DocFooter from "@/components/composer/docs/DocFooter";
import DocHeader from "@/components/composer/docs/DocHeader";
import ImageField from "@/components/composer/docs/ImageField";
import { PAGE_CATEGORIES, categoryOf } from "@/lib/page-sizes";
import { FOOTER_TEMPLATES, HEADER_TEMPLATES } from "@/lib/doc-chrome";
import { cn } from "@/lib/utils";

const MARGINS = [
  { value: 32, label: "Narrow" },
  { value: 56, label: "Normal" },
  { value: 88, label: "Wide" },
];

const SECTIONS = [
  { id: "page", label: "Page" },
  { id: "header", label: "Header" },
  { id: "footer", label: "Footer" },
];

const label = "mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted";
const selectClass =
  "mt-1.5 h-8 w-full rounded-lg border border-line bg-surface px-1.5 text-[11px] font-medium text-ink outline-none";

// Page setup: the sheet the document is written and printed on — its size,
// orientation, margins, and the header and footer that print with it. Nothing
// changes until Save, and Save applies the whole sheet at once.
export default function PageSetup({ open, onClose, prefs, onUpdate }) {
  const [draft, setDraft] = useState(prefs);
  const [section, setSection] = useState("page");

  useEffect(() => {
    if (open) {
      setDraft(prefs);
      setSection("page");
    }
    // Only when the dialog opens: later edits stay in the draft until Save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));

  // Picking a design also lays in its sample letterhead — a name, an address, a
  // contact line — but only where the author has not written their own text.
  const pick = (kind, id) => {
    const list = kind === "header" ? HEADER_TEMPLATES : FOOTER_TEMPLATES;
    const sample = list.find((item) => item.id === id)?.sample || {};
    const patch = { [`${kind}Template`]: id };
    if (sample.title && !String(draft[kind] || "").trim()) patch[kind] = sample.title;
    if (sample.sub && !String(draft[`${kind}Sub`] || "").trim()) patch[`${kind}Sub`] = sample.sub;
    set(patch);
  };
  const save = () => {
    onUpdate(draft);
    onClose();
  };
  const active = categoryOf(draft.pageSize);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col gap-0 rounded-[20px] p-0">
        <DialogHeader className="border-b border-line px-4 py-3 text-left">
          <DialogTitle className="text-base">Page setup</DialogTitle>
          <DialogDescription className="text-xs">
            Size, margins, header and footer for the sheet you write and print on.
          </DialogDescription>
        </DialogHeader>

        <div className="flex shrink-0 gap-1 border-b border-line px-4 py-2">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "h-8 rounded-lg px-3 text-[12px] font-semibold transition-colors",
                section === item.id
                  ? "bg-brand-violet/10 text-brand-violet"
                  : "text-ink-muted hover:bg-muted hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {section === "page" && (
            <div className="space-y-4">
              <div>
                <p className={label}>Paper size</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {PAGE_CATEGORIES.map((category) => {
                    const current = category.sizes.some((size) => size.id === draft.pageSize);
                    return (
                      <div
                        key={category.id}
                        className={cn(
                          "rounded-xl border px-2.5 py-2 transition-colors",
                          current ? "border-brand-violet bg-brand-violet/5" : "border-line"
                        )}
                      >
                        <p className="text-xs font-semibold text-ink">{category.label}</p>
                        <p className="text-[10px] text-ink-muted">{category.note}</p>
                        <select
                          aria-label={`${category.label} sizes`}
                          value={current ? draft.pageSize : ""}
                          onChange={(event) => set({ pageSize: event.target.value })}
                          className={selectClass}
                        >
                          <option value="" disabled>
                            Choose a size…
                          </option>
                          {category.sizes.map((size) => (
                            <option key={size.id} value={size.id}>
                              {size.label} · {size.note}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-ink-muted">
                  {active.label} · {active.sizes.find((size) => size.id === draft.pageSize)?.note || ""}
                </p>
              </div>

              <div>
                <p className={label}>Orientation</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "portrait", label: "Portrait" },
                    { id: "landscape", label: "Landscape" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => set({ orientation: item.id })}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                        (draft.orientation || "portrait") === item.id
                          ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
                          : "border-line text-ink-muted hover:border-brand-violet/40 hover:text-ink"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={label}>Margins</p>
                <div className="grid grid-cols-3 gap-2">
                  {MARGINS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => set({ margin: item.value })}
                      className={cn(
                        "rounded-xl border px-2 py-2 text-xs font-semibold transition-colors",
                        Number(draft.margin || 56) === item.value
                          ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
                          : "border-line text-ink-muted hover:border-brand-violet/40 hover:text-ink"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-ink">Page numbers</p>
                  <p className="text-[11px] text-ink-muted">
                    Counts the pages as the document grows, in the header or footer.
                  </p>
                </div>
                <Switch
                  checked={draft.pageNumbers !== false}
                  onCheckedChange={(value) => set({ pageNumbers: value })}
                  aria-label="Page numbers"
                />
              </div>
            </div>
          )}

          {section === "header" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-white px-3 py-3">
                {(draft.headerTemplate || "minimal") === "none" ? (
                  <p className="text-[11px] text-ink-muted">No header prints on the page.</p>
                ) : (
                  <DocHeader prefs={draft} pages={12} onEdit={set} />
                )}
                <p className="text-[10px] text-ink-muted">
                  Click the header above and type — it prints exactly as you see it.
                </p>
              </div>

              <div>
                <p className={label}>Header design</p>
                <ChromeGallery
                  kind="header"
                  templates={HEADER_TEMPLATES}
                  value={draft.headerTemplate || "minimal"}
                  onPick={(id) => pick("header", id)}
                  prefs={draft}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="doc-header" className={label}>
                    Title line
                  </label>
                  <Input
                    id="doc-header"
                    value={draft.header || ""}
                    onChange={(event) => set({ header: event.target.value })}
                    placeholder="Document title or chapter name"
                    className="h-9 rounded-lg border-line text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="doc-header-sub" className={label}>
                    Second line
                  </label>
                  <Input
                    id="doc-header-sub"
                    value={draft.headerSub || ""}
                    onChange={(event) => set({ headerSub: event.target.value })}
                    placeholder="Author, series or imprint"
                    className="h-9 rounded-lg border-line text-xs"
                  />
                </div>
              </div>

              <ImageField
                label="Header image or logo"
                value={draft.headerImage || ""}
                onChange={(url) => set({ headerImage: url })}
              />

              <ChromeFormat prefix="header" draft={draft} set={set} label={label} />
            </div>
          )}

          {section === "footer" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-white px-3 py-3">
                {(draft.footerTemplate || "rule") === "none" ? (
                  <p className="text-[11px] text-ink-muted">Nothing prints under the text.</p>
                ) : (
                  <DocFooter prefs={draft} pages={12} onEdit={set} />
                )}
                <p className="text-[10px] text-ink-muted">
                  Click the footer above and type — it prints exactly as you see it.
                </p>
              </div>

              <div>
                <p className={label}>Footer design</p>
                <ChromeGallery
                  kind="footer"
                  templates={FOOTER_TEMPLATES}
                  value={draft.footerTemplate || "rule"}
                  onPick={(id) => pick("footer", id)}
                  prefs={draft}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="doc-footer" className={label}>
                    Copyright line
                  </label>
                  <Input
                    id="doc-footer"
                    value={draft.footer || ""}
                    onChange={(event) => set({ footer: event.target.value })}
                    placeholder="Author name, copyright line"
                    className="h-9 rounded-lg border-line text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="doc-footer-sub" className={label}>
                    Second line
                  </label>
                  <Input
                    id="doc-footer-sub"
                    value={draft.footerSub || ""}
                    onChange={(event) => set({ footerSub: event.target.value })}
                    placeholder="Website, email or address"
                    className="h-9 rounded-lg border-line text-xs"
                  />
                </div>
              </div>

              <ImageField
                label="Footer image or logo"
                value={draft.footerImage || ""}
                onChange={(url) => set({ footerImage: url })}
              />

              <ChromeFormat prefix="footer" draft={draft} set={set} label={label} />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line px-4 py-3">
          <p className="hidden text-[11px] text-ink-muted sm:block">Nothing changes until you save.</p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 rounded-lg border-line px-3 text-xs font-semibold text-ink"
            >
              Cancel
            </Button>
            <Button type="button" onClick={save} className="btn-brand h-9 rounded-full px-4 text-xs font-semibold">
              Save page setup
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}