import { useCallback, useEffect, useRef, useState } from "react";
import { saveDesign } from "@/lib/studio/storage";

const DEBOUNCE = 1400;
// A save that fails waits and tries again: the network to the database can drop
// for a moment, and losing a design to one bad request isn't acceptable.
const BACKOFF = [2000, 5000, 12000];

// Autosaves a design: one request in flight at a time, a change that lands
// during a save queues exactly one more, and a failure is retried with backoff
// until it succeeds (or `retry` is pressed after the last attempt).
export default function useDesignSave({ id, owned, project, at }) {
  const [save, setSave] = useState({ state: "saved", at: at ? new Date(at) : new Date() });
  const latest = useRef(project);
  const dirty = useRef(false);
  const running = useRef(false);
  const attempts = useRef(0);
  const timer = useRef(null);
  latest.current = project;

  const flush = useCallback(async () => {
    if (running.current || !dirty.current) return;
    running.current = true;
    dirty.current = false;
    setSave((current) => ({ ...current, state: "saving" }));
    try {
      await saveDesign(id, latest.current, owned);
      attempts.current = 0;
      setSave({ state: "saved", at: new Date() });
    } catch {
      dirty.current = true;
      const wait = BACKOFF[attempts.current];
      attempts.current += 1;
      if (wait === undefined) {
        setSave((current) => ({ ...current, state: "error" }));
      } else {
        timer.current = setTimeout(flush, wait);
      }
    } finally {
      running.current = false;
    }
  }, [id, owned]);

  // Any change to the design schedules a save; changes made while one is
  // running leave it marked dirty so a second one follows.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    dirty.current = true;
    attempts.current = 0;
    setSave((current) => ({ ...current, state: "dirty" }));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, DEBOUNCE);
    return () => clearTimeout(timer.current);
  }, [project, flush]);

  // Leaving the page or the design saves what is still unsaved.
  useEffect(() => {
    const leave = () => {
      if (dirty.current) flush();
    };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", leave);
      leave();
    };
  }, [flush]);

  const retry = useCallback(() => {
    attempts.current = 0;
    dirty.current = true;
    clearTimeout(timer.current);
    flush();
  }, [flush]);

  return [save, retry];
}
