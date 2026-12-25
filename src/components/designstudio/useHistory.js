import { useCallback, useState } from "react";

const LIMIT = 80;

// Holds the current project with an undo and redo stack. `commit` records a step,
// `live` changes the project without recording (for drags), and `mark` records
// the step a drag is about to change.
export default function useHistory(initial) {
  const [state, setState] = useState(() => ({ present: initial, past: [], future: [] }));

  const commit = useCallback((change) => {
    setState((current) => {
      const next = typeof change === "function" ? change(current.present) : change;
      if (!next || next === current.present) return current;
      return { present: next, past: [...current.past.slice(-LIMIT), current.present], future: [] };
    });
  }, []);

  const live = useCallback((change) => {
    setState((current) => {
      const next = typeof change === "function" ? change(current.present) : change;
      if (!next || next === current.present) return current;
      return { ...current, present: next };
    });
  }, []);

  const mark = useCallback(() => {
    setState((current) => ({
      ...current,
      past: [...current.past.slice(-LIMIT), current.present],
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setState((current) => {
      if (!current.past.length) return current;
      const past = current.past.slice(0, -1);
      return { present: current.past[current.past.length - 1], past, future: [current.present, ...current.future] };
    });
  }, []);

  const redo = useCallback(() => {
    setState((current) => {
      if (!current.future.length) return current;
      const [next, ...future] = current.future;
      return { present: next, past: [...current.past, current.present], future };
    });
  }, []);

  return {
    project: state.present,
    commit,
    live,
    mark,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}
