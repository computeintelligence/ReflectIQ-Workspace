import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { loadFormio } from "@/lib/formio-loader";

const BLANK = { display: "form", components: [] };

// The form builder. Form.io draws the drag-and-drop canvas; every change it
// reports is handed back so the page can save the form to its own record.
export default function FormBuilder({ schema, onChange }) {
  const host = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const changeRef = useRef(onChange);
  const initial = useRef(schema);

  changeRef.current = onChange;

  useEffect(() => {
    let alive = true;
    let instance = null;

    loadFormio()
      .then((Formio) => {
        if (!alive || !host.current) return null;
        return Formio.builder(host.current, initial.current || BLANK, {
          noDefaultSubmitButton: true,
          builder: { basic: { default: true } },
        });
      })
      .then((formio) => {
        if (!formio || !alive) return;
        instance = formio;
        setReady(true);
        formio.on("change", () => changeRef.current?.(formio.schema));
      })
      .catch((loadError) => {
        if (alive) setError(loadError?.message || "The form builder didn't start.");
      });

    return () => {
      alive = false;
      try {
        instance?.destroy?.(true);
      } catch {
        /* the builder is already gone */
      }
    };
    // The form is loaded once; later saves must not rebuild the builder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <p className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        {error}
      </p>
    );
  }

  return (
    <div className="relative rounded-2xl border border-line bg-surface p-2">
      {!ready && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading the form builder…
        </div>
      )}
      <div ref={host} className="min-h-[420px] w-full" />
    </div>
  );
}