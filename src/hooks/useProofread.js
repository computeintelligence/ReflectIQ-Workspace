import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { proofreadContent } from "@/lib/proof-fns";

const STORE = "reflectiq.proofread";

// The proofreading bot's state: whether it is on for this studio, what it found,
// and the debounce that keeps it from running on every keystroke. The switch is
// remembered per studio, so a spreadsheet can be checked while a document is not.
export default function useProofread({ mode, title = "", content, min = 20 }) {
  const check = useServerFn(proofreadContent);
  const [enabled, setEnabled] = useState(false);
  const [issues, setIssues] = useState([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const runId = useRef(0);

  // Read after mount, so the first render on the server and in the browser match.
  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(`${STORE}:${mode}`) === "on");
    } catch {
      /* a browser that blocks storage simply starts switched off */
    }
  }, [mode]);

  const text = String(content || "");

  const run = useCallback(async () => {
    if (text.trim().length < min) {
      setIssues([]);
      return;
    }
    const id = runId.current + 1;
    runId.current = id;
    setChecking(true);
    setError("");
    try {
      const result = await check({
        data: { mode, title: String(title || "").slice(0, 200), content: text.slice(0, 12000) },
      });
      if (runId.current !== id) return;
      setIssues((result?.issues || []).map((issue, index) => ({ ...issue, id: `${id}-${index}` })));
    } catch (checkError) {
      if (runId.current !== id) return;
      setError(checkError?.message || "The check didn't come back. Try again.");
    } finally {
      if (runId.current === id) setChecking(false);
    }
  }, [check, mode, text, title, min]);

  useEffect(() => {
    if (!enabled) return undefined;
    const id = setTimeout(run, 1600);
    return () => clearTimeout(id);
  }, [enabled, run]);

  const toggle = useCallback(() => {
    setEnabled((on) => {
      const next = !on;
      try {
        window.localStorage.setItem(`${STORE}:${mode}`, next ? "on" : "off");
      } catch {
        /* the switch still works for this session */
      }
      if (!next) {
        runId.current += 1;
        setIssues([]);
        setChecking(false);
        setError("");
      }
      return next;
    });
  }, [mode]);

  const dismiss = useCallback(
    (id) => setIssues((current) => current.filter((issue) => issue.id !== id)),
    []
  );

  return { enabled, toggle, issues, checking, error, run, dismiss };
}