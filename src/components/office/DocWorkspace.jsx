import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { backend } from "@/api/backend";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

// One saved document in the workspace: loads the record, keeps its title in the
// page, and hands the editor a save function so every editor stores the same way.
export default function DocWorkspace({ fileId, kind, icon, emptyTitle, emptyText, backTo, children }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    setFile(null);
    setError(null);
    setMissing(false);

    backend.entities.DocFile.get(fileId)
      .then((record) => {
        if (!alive) return;
        if (record.kind !== kind) {
          setMissing(true);
          return;
        }
        setFile(record);
      })
      .catch((loadError) => {
        if (!alive) return;
        if (loadError?.status === 404) setMissing(true);
        else setError(loadError?.message || "We couldn't open that file.");
      });

    return () => {
      alive = false;
    };
  }, [fileId, kind]);

  const save = useCallback(
    async (patch) => {
      const next = { ...patch, last_opened_at: new Date().toISOString() };
      await backend.entities.DocFile.update(fileId, next);
      setFile((current) => (current ? { ...current, ...next } : current));
    },
    [fileId]
  );

  if (missing) {
    return (
      <EmptyState icon={icon} title={emptyTitle} description={emptyText}>
        <Button asChild className="btn-brand h-11 rounded-xl px-4 text-sm font-semibold">
          <Link to={backTo}>Back to the list</Link>
        </Button>
      </EmptyState>
    );
  }

  if (error) return <ErrorState title="We couldn't open that file" message={error} />;
  if (!file) return <LoadingState rows={3} label="Opening your file" />;

  return children({ file, save });
}