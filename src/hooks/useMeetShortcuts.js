import { useEffect, useRef } from "react";

const TYPING = 'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="menu"], [role="dialog"]';

// Keyboard control of the call. Never fires while someone is typing or using a
// menu, and Space is left alone on a focused button so it still presses it.
export default function useMeetShortcuts(actions, enabled) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    if (!enabled) return undefined;
    let holding = false;
    const release = () => {
      if (!holding) return;
      holding = false;
      actionsRef.current.endTalk();
    };

    const onKeyDown = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.defaultPrevented || target?.closest(TYPING)) return;
      const key = event.key.toLowerCase();
      const act = actionsRef.current;

      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && (key === "d" || key === "e")) {
        event.preventDefault();
        if (event.repeat) return;
        if (key === "d") act.mic();
        else act.camera();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.code === "Space") {
        if (target?.closest('button, a, [role="button"], summary')) return;
        event.preventDefault();
        if (!event.repeat && !holding) holding = act.startTalk();
        return;
      }
      if (event.repeat) return;
      if (key === "m") act.mic();
      else if (key === "v") act.camera();
      else if (key === "h") act.hand();
      else if (key === "c") act.captions();
      else if (key === "?") act.help();
    };
    const onKeyUp = (event) => {
      if (event.code === "Space") release();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    return () => {
      release();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
    };
  }, [enabled]);
}
