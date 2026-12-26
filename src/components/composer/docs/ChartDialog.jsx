import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CHART_TYPES, DEFAULT_CHART, PALETTES, chartSvg, svgUrl } from "@/lib/chartRender";
import { cn } from "@/lib/utils";

const cell = "h-8 w-full rounded-md border border-line bg-surface px-2 text-[12px] text-ink outline-none focus:border-brand-violet";

// Insert › Chart: pick a type, type in your own numbers, watch the chart draw
// itself, then place it in the page.
export default function ChartDialog({ open, kind, initial, onClose, onInsert }) {
  const [chart, setChart] = useState(DEFAULT_CHART);

  useEffect(() => {
    if (open && initial) setChart(initial);
    else if (open) setChart((current) => ({ ...current, type: CHART_TYPES.some((t) => t.id === kind) ? kind : current.type }));
  }, [open, kind, initial]);

  const svg = useMemo(() => chartSvg(chart), [chart]);
  const set = (patch) => setChart((current) => ({ ...current, ...patch }));
  const single = ["pie", "donut"].includes(chart.type);

  const setRow = (index, patch) => set({ rows: chart.rows.map((row, i) => (i === index ? { ...row, ...patch } : row)) });
  const setValue = (index, s, v) => setRow(index, { values: chart.rows[index].values.map((old, i) => (i === s ? v : old)) });
  const addSeries = () =>
    chart.series.length < 3 &&
    set({ series: [...chart.series, `Series ${chart.series.length + 1}`], rows: chart.rows.map((row) => ({ ...row, values: [...row.values, 0] })) });
  const dropSeries = () =>
    chart.series.length > 1 && set({ series: chart.series.slice(0, -1), rows: chart.rows.map((row) => ({ ...row, values: row.values.slice(0, -1) })) });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-4xl [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit the chart" : "Insert a chart"}</DialogTitle>
          <DialogDescription>Type your own numbers — the chart redraws as you go and stays editable on the page.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-line bg-white p-2 shadow-sm [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="flex flex-wrap gap-1.5">
              {CHART_TYPES.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => set({ type: type.id })}
                  className={cn(
                    "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                    chart.type === type.id ? "border-brand-violet bg-brand-violet/10 text-brand-violet" : "border-line text-ink-muted hover:bg-muted"
                  )}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-[12px] font-medium text-ink">
              Title
              <input value={chart.title} onChange={(event) => set({ title: event.target.value })} className={cn(cell, "mt-1")} maxLength={80} />
            </label>

            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[320px] text-[12px]">
                <thead>
                  <tr className="bg-muted/60 text-left text-ink-muted">
                    <th className="px-2 py-1.5 font-semibold">Label</th>
                    {(single ? chart.series.slice(0, 1) : chart.series).map((name, s) => (
                      <th key={s} className="px-1 py-1">
                        <input
                          value={name}
                          onChange={(event) => set({ series: chart.series.map((old, i) => (i === s ? event.target.value : old)) })}
                          aria-label={`Series ${s + 1} name`}
                          className={cn(cell, "h-7 font-semibold")}
                        />
                      </th>
                    ))}
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row, index) => (
                    <tr key={index} className="border-t border-line">
                      <td className="p-1">
                        <input value={row.label} onChange={(event) => setRow(index, { label: event.target.value })} aria-label={`Row ${index + 1} label`} className={cell} />
                      </td>
                      {(single ? [0] : chart.series.map((_, s) => s)).map((s) => (
                        <td key={s} className="p-1">
                          <input
                            type="number"
                            min="0"
                            value={row.values[s] ?? 0}
                            onChange={(event) => setValue(index, s, event.target.value)}
                            aria-label={`${row.label} value`}
                            className={cell}
                          />
                        </td>
                      ))}
                      <td className="p-1 text-center">
                        <button
                          type="button"
                          aria-label="Remove row"
                          disabled={chart.rows.length <= 2}
                          onClick={() => set({ rows: chart.rows.filter((_, i) => i !== index) })}
                          className="rounded p-1 text-ink-muted hover:text-destructive disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-2 text-[12px]">
              <button
                type="button"
                disabled={chart.rows.length >= 12}
                onClick={() => set({ rows: [...chart.rows, { label: `Item ${chart.rows.length + 1}`, values: chart.series.map(() => 40) }] })}
                className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> Add row
              </button>
              {!single && (
                <>
                  <button type="button" onClick={addSeries} disabled={chart.series.length >= 3} className="rounded-md border border-line px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-40">
                    Add series
                  </button>
                  <button type="button" onClick={dropSeries} disabled={chart.series.length <= 1} className="rounded-md border border-line px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-40">
                    Remove series
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
              {[
                ["legend", "Legend"],
                ["labels", "Value labels"],
                ["grid", "Gridlines"],
              ].map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-1.5 text-ink">
                  <input type="checkbox" checked={chart[key]} onChange={(event) => set({ [key]: event.target.checked })} className="accent-[#6d4aff]" />
                  {label}
                </label>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-ink">Colours</span>
              {Object.entries(PALETTES).map(([name, colors]) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={`${name} colours`}
                  aria-pressed={chart.palette === name}
                  onClick={() => set({ palette: name })}
                  className={cn("flex overflow-hidden rounded-full border-2", chart.palette === name ? "border-brand-violet" : "border-transparent")}
                >
                  {colors.slice(0, 3).map((color) => (
                    <span key={color} className="h-5 w-3" style={{ background: color }} />
                  ))}
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-ink hover:bg-muted">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onInsert(svgUrl(svg), `${chart.title || chart.type} chart`, chart);
                  onClose();
                }}
                className="rounded-lg bg-[#2F5FB8] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#264E9B]"
              >
                {initial ? "Update chart" : "Insert chart"}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
