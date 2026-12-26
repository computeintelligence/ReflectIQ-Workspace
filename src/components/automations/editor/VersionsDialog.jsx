import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { keys, listVersions } from "@/lib/automations/client";
import { moment } from "@/lib/automations/time";

// What was published before. Restoring only fills the draft, so it can be looked
// over, undone or published like any other change.
export default function VersionsDialog({ automationId, open, onOpenChange, onRestore }) {
  const { data: versions, isPending, isError, refetch } = useQuery({
    queryKey: keys.versions(automationId),
    queryFn: () => listVersions(automationId),
    enabled: open,
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(560px,85dvh)] max-w-md flex-col gap-0 rounded-3xl p-0 py-5">
        <DialogTitle className="px-5 text-base font-semibold text-ink">Versions</DialogTitle>
        <DialogDescription className="px-5 pb-3 pt-1 text-[13px] text-ink-muted">Each time you publish, a copy is kept here. The newest 30 are kept.</DialogDescription>
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {isPending && <p role="status" className="flex items-center gap-2 py-3 text-[13px] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading versions…</p>}
          {isError && (
            <p className="py-3 text-[13px] text-ink-muted">
              We couldn't load the versions. <button type="button" onClick={() => refetch()} className="font-semibold text-primary">Try again</button>
            </p>
          )}
          {versions && !versions.length && <p className="py-3 text-[13px] text-ink-muted">No versions yet. The next one is kept when you publish.</p>}
          <ul>
            {versions?.map(({ id, number, graph, note, created_date }) => (
              <li key={id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-ink">Version {number}</p>
                  <p className="text-[12.5px] text-ink-muted">
                    {moment(created_date)}, {graph.nodes.length} {graph.nodes.length === 1 ? "step" : "steps"}
                  </p>
                  {note && <p className="mt-0.5 break-words text-[12.5px] text-ink-muted">{note}</p>}
                </div>
                <Button variant="outline" size="sm" aria-label={`Restore version ${number}`} onClick={() => onRestore({ number, graph })}>Restore</Button>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
