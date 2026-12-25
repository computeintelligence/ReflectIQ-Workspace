import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import ReflectIQPanel from "@/components/reflectiq/ReflectIQPanel";
import { ReflectIQContext } from "@/components/reflectiq/reflectiq-context";
import { askReflectIQ, composeArtifact } from "@/lib/reflectiq-fns";

// One assistant for the whole workspace. A studio registers itself while it is
// open, so ReflectIQ knows which file it is looking at and how to add content
// back into it; with nothing open it simply answers questions or makes a file.
export function ReflectIQProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [artifact, setArtifact] = useState(null);
  const [composing, setComposing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ask = useServerFn(askReflectIQ);
  const composeCall = useServerFn(composeArtifact);

  // The panel is a dialog: it is only mounted in the browser, so it can never
  // interfere with the first render of a page.
  useEffect(() => setMounted(true), []);

  const register = useCallback((next) => {
    setSession(next);
    return () => setSession((current) => (current === next ? null : current));
  }, []);

  const studioId = session?.studio || "general";

  // A new file means a fresh conversation — the old one was about something else.
  useEffect(() => {
    setMessages([]);
    setError("");
    setArtifact(null);
  }, [studioId, session?.label]);

  // A finished file the assistant decided to make for the message. The reply
  // already says what it is, so only the file card is added to the conversation.
  const deliver = useCallback(
    async (file) => {
      setComposing(true);
      setArtifact(null);
      try {
        const made = await composeCall({
          data: {
            kind: file.kind,
            flavor: file.flavor || "image",
            prompt: String(file.brief || "").slice(0, 1200),
            context: String(session?.getContext?.() || "").slice(0, 4000),
          },
        });
        setArtifact(made);
      } catch (fileError) {
        setError(fileError?.message || "ReflectIQ couldn't make that file. Try again.");
      } finally {
        setComposing(false);
      }
    },
    [composeCall, session]
  );

  const send = useCallback(
    async (raw, attachments = []) => {
      const text = String(raw || "").trim();
      if (!text || busy) return;

      const files = Array.isArray(attachments) ? attachments.slice(0, 6) : [];
      const history = messages
        .slice(-8)
        .map((message) => ({ role: message.role, text: message.text }));

      setMessages((current) => [...current, { role: "user", text, files }]);
      setBusy(true);
      setError("");

      try {
        const result = await ask({
          data: {
            studio: studioId,
            message: text,
            context: String(session?.getContext?.() || "").slice(0, 8000),
            canFormat: Boolean(session?.canFormat),
            history,
            attachments: files.map((file) => ({ file_uri: file.file_uri, name: file.name })),
          },
        });
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            text: result.reply || "I couldn't put that into words. Try asking again.",
            insert: result.insert || "",
            actions: Array.isArray(result.actions) ? result.actions : [],
          },
        ]);
        if (result.file) await deliver(result.file);
      } catch (sendError) {
        setError(sendError?.message || "ReflectIQ couldn't answer. Please try again.");
      } finally {
        setBusy(false);
      }
    },
    [ask, busy, deliver, messages, session, studioId]
  );

  // Nothing reaches the file until this runs.
  const insert = useCallback(
    async (message) => {
      if (!message?.insert || !session?.onInsert) return;
      try {
        await session.onInsert(message.insert);
        setMessages((current) =>
          current.map((item) => (item === message ? { ...item, inserted: true } : item))
        );
        toast.success("ReflectIQ added it to your file");
      } catch {
        toast.error("That didn't land in the file — copy it instead.");
      }
    },
    [session]
  );

  // Styling reaches the document the same way: only once the author approves.
  const applyActions = useCallback(
    async (message) => {
      const actions = Array.isArray(message?.actions) ? message.actions : [];
      if (!actions.length || !session?.onCommand) return;
      try {
        await session.onCommand(actions);
        setMessages((current) =>
          current.map((item) => (item === message ? { ...item, applied: true } : item))
        );
        toast.success("ReflectIQ styled your document");
      } catch {
        toast.error("That didn't land in the document — try again.");
      }
    },
    [session]
  );

  // A whole file, not a snippet: ReflectIQ writes it, the panel offers the
  // download and the save.
  const compose = useCallback(
    async (kind, brief, flavor = "image") => {
      const prompt = String(brief || "").trim();
      if (!prompt) {
        toast("Tell ReflectIQ what the file should be about first");
        return null;
      }
      if (composing) return null;

      setComposing(true);
      setError("");
      setArtifact(null);

      try {
        const result = await composeCall({
          data: {
            kind,
            flavor,
            prompt: prompt.slice(0, 1200),
            context: String(session?.getContext?.() || "").slice(0, 4000),
          },
        });
        setArtifact(result);
        setMessages((current) => [
          ...current,
          { role: "user", text: prompt },
          { role: "assistant", text: result.summary || `Here is your ${kind}.` },
        ]);
        return result;
      } catch (composeError) {
        setError(composeError?.message || "ReflectIQ couldn't make that file. Try again.");
        return null;
      } finally {
        setComposing(false);
      }
    },
    [composeCall, composing, session]
  );

  const clearArtifact = useCallback(() => setArtifact(null), []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      session,
      messages,
      send,
      busy,
      error,
      insert,
      applyActions,
      compose,
      composing,
      artifact,
      clearArtifact,
      register,
    }),
    [
      open,
      session,
      messages,
      send,
      busy,
      error,
      insert,
      applyActions,
      compose,
      composing,
      artifact,
      clearArtifact,
      register,
    ]
  );

  return (
    <ReflectIQContext.Provider value={value}>
      {children}
      {mounted && <ReflectIQPanel />}
    </ReflectIQContext.Provider>
  );
}