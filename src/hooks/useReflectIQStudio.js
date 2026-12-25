import { useEffect, useRef } from "react";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";

// Tells ReflectIQ which studio is open, what it should read, how to add content
// back, and — for a document — how to apply the formatting it proposes. The
// latest props are read through a ref, so a studio never has to re-register on
// every keystroke.
export default function useReflectIQStudio({ studio, label, insertLabel, getContext, onInsert, onCommand }) {
  const { register } = useReflectIQ();
  const latest = useRef({ getContext, onInsert, onCommand });
  latest.current = { getContext, onInsert, onCommand };
  const canFormat = Boolean(onCommand);

  useEffect(() => {
    if (!register) return undefined;
    const session = {
      studio,
      label,
      insertLabel,
      canInsert: Boolean(onInsert),
      canFormat,
      getContext: () => latest.current.getContext?.() || "",
      onInsert: (text) => latest.current.onInsert?.(text),
      onCommand: (actions) => latest.current.onCommand?.(actions),
    };
    return register(session);
    // Only a different studio or file replaces the registration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, studio, label, insertLabel, canFormat]);
}