import { SHAPE_GROUPS, SHAPE_KINDS, shapeAttrs, shapeHtml } from "@/lib/shapes";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Inserting a shape: a full gallery, grouped, with every tile drawn the way the
// page will draw it — so what you pick is what lands at the caret.
export default function ShapePicker({ open, onClose, onPick }) {
  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Shapes and lines</DialogTitle>
          <DialogDescription>
            Insert a rule, an arrow, a box or a callout at the caret. Style it from the bar that appears under the toolbar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {SHAPE_GROUPS.map((group) => (
            <div key={group} className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{group}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SHAPE_KINDS.filter((kind) => kind.group === group).map((kind) => {
                  const preview = shapeAttrs(kind.id);
                  return (
                    <button
                      key={kind.id}
                      type="button"
                      onClick={() => onPick(kind.id)}
                      className="flex min-h-[74px] flex-col justify-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-left transition-colors hover:border-brand-violet/50 hover:bg-brand-violet/5"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none overflow-hidden"
                        dangerouslySetInnerHTML={{
                          __html: shapeHtml({
                            ...preview,
                            height: kind.id === "divider" ? 0 : 30,
                            strokeWidth: Math.min(Number(preview.strokeWidth) || 2, 4),
                          }),
                        }}
                      />
                      <span className="text-[11px] font-semibold leading-tight text-ink">{kind.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}