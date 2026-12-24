import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { loadFormio } from "@/lib/formio-loader";

// A form as a visitor answers it. Form.io draws the fields and its own submit
// button; the submit is handed to the page instead of being posted anywhere,
// because the answers belong in this app's database.
export default function FormRunner({ schema, onSubmit }) {
  const host = useRef(null);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const submitRef = useRef(onSubmit);
  const sendingRef = useRef(false);

  submitRef.current = onSubmit;

  useEffect(() => {
    let alive = true;
    let instance = null;

    loadFormio()
      .then((Formio) => {
        if (!alive || !host.current) return null;
        return Formio.createForm(host.current, schema, { noAlerts: true });
      })
      .then((formio) => {
        if (!formio || !alive) return;
        instance = formio;

        // The renderer's own submit is answered here, so nothing is sent to a
        // form server that isn't there.
        formio.submit = (done) => {
          if (sendingRef.current) return Promise.resolve();
          sendingRef.current = true;
          setSending(true);
          const answers = formio.getValue() || formio.submission?.data || {};
          return Promise.resolve(submitRef.current?.(answers))
            .then(() => {
              setDone(true);
              done?.();
            })
            .catch((submitError) => {
              setError(submitError?.message || "We couldn't send your answers. Try again.");
              sendingRef.current = false;
              setSending(false);
            });
        };
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "This form didn't load.");
      });

    return () => {
      alive = false;
      try {
        instance?.destroy?.(true);
      } catch {
        /* the form is already gone */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-500" aria-hidden="true" />
        <p className="text-lg font-semibold text-ink">Your response has been recorded</p>
        <p className="text-sm text-ink-muted">Thanks — the form owner can see your answers.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {sending && (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Sending your answers…
        </p>
      )}
      <div ref={host} className="rounded-2xl border border-line bg-surface p-4" />
    </div>
  );
}