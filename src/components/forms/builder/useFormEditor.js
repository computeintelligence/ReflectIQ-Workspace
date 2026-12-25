import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { schemaOf } from "@/components/forms/form-schema";

const SAVE_AFTER = 800;
const MERGE_WITHIN = 900;
const STEPS = 80;

// The form being built: its questions, its title and description, every step
// taken so undo can walk back, and a save that waits for a pause in the typing.
export default function useFormEditor(file, save) {
  const [state, setState] = useState(() => ({
    now: { schema: schemaOf(file.snapshot), title: file.title || "", description: file.description || "" },
    past: [],
    future: [],
  }));
  const [status, setStatus] = useState("saved");
  const current = useRef(state.now);
  const saved = useRef(state.now);
  const timer = useRef(null);
  const step = useRef({ tag: "", at: 0 });
  const saveRef = useRef(save);
  saveRef.current = save;
  current.current = state.now;

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const next = current.current;
    const before = saved.current;
    const patch = {};
    if (next.schema !== before.schema) patch.snapshot = next.schema;
    if (next.title !== before.title) patch.title = next.title.trim() || "Untitled form";
    if (next.description !== before.description) patch.description = next.description;
    if (!Object.keys(patch).length) return;
    saved.current = next;
    setStatus("saving");
    try {
      await saveRef.current(patch);
      setStatus(current.current === next ? "saved" : "saving");
    } catch {
      // What failed is still unsaved, so the next change or retry sends it again.
      saved.current = before;
      setStatus("failed");
      toast.error("Your last change isn't saved yet.", { action: { label: "Retry", onClick: () => flush() } });
    }
  }, []);

  useEffect(() => {
    if (state.now === saved.current) return undefined;
    setStatus("saving");
    timer.current = setTimeout(flush, SAVE_AFTER);
    return () => clearTimeout(timer.current);
  }, [state.now, flush]);

  // Leaving the builder inside the pause must not drop the last edit.
  useEffect(() => {
    const leave = () => flush();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      flush();
    };
  }, [flush]);

  // Typing in one box is one step back, not one per letter: edits that share a
  // tag and follow closely are folded together.
  const change = useCallback((make, tag = "") => {
    setState(({ now, past }) => {
      const next = { ...now, ...make(now) };
      const fold = tag && step.current.tag === tag && Date.now() - step.current.at < MERGE_WITHIN && past.length;
      step.current = { tag, at: Date.now() };
      return { now: next, past: fold ? past : [...past, now].slice(-STEPS), future: [] };
    });
  }, []);

  const apply = useCallback(
    (make, tag) => change((now) => ({ schema: typeof make === "function" ? make(now.schema) : schemaOf(make) }), tag),
    [change]
  );
  const undo = useCallback(() => {
    step.current = { tag: "", at: 0 };
    setState((s) => (s.past.length ? { now: s.past.at(-1), past: s.past.slice(0, -1), future: [s.now, ...s.future] } : s));
  }, []);
  const redo = useCallback(() => {
    step.current = { tag: "", at: 0 };
    setState((s) => (s.future.length ? { now: s.future[0], past: [...s.past, s.now], future: s.future.slice(1) } : s));
  }, []);

  return {
    ...state.now,
    status,
    apply,
    setMeta: (patch) => change(() => patch, Object.keys(patch)[0]),
    setSettings: (patch, tag) => apply((schema) => ({ ...schema, settings: { ...schema.settings, ...patch } }), tag || Object.keys(patch)[0]),
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    flush,
  };
}
