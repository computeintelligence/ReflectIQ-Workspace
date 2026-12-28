import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import ReflectIQPanel from "@/components/reflectiq/ReflectIQPanel";
import { ReflectIQContext } from "@/components/reflectiq/reflectiq-context";
import { useAccountRefresh } from "@/hooks/useAccount";
import { CHATS_QUERY_KEY, getChat, saveChat } from "@/lib/assistant-chats";
import { askReflectIQ, composeArtifact } from "@/lib/reflectiq-fns";
import { readBrand } from "@/lib/studio/brand";
import { getActiveWorkspaceId, onWorkspaceChange } from "@/lib/workspace-scope";

// `messages` and `artifact` hold what was last saved for the chat; `pending` is
// set while an answer or a file is on its way.
const blankChat = () => ({ id: crypto.randomUUID(), messages: [], artifact: null, pending: false });

// The brand kit is kept on this device, so every request carries it to the
// assistant. Account and workspace details are read on the server instead.
const brandKit = () => {
  const kit = readBrand();
  return { colors: (kit.colors || []).slice(0, 6), heading: kit.heading || "", body: kit.body || "" };
};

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
  const [chatId, setChatId] = useState(null);
  const chatRef = useRef(null);
  const saves = useRef(Promise.resolve());
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const ask = useServerFn(askReflectIQ);
  const composeCall = useServerFn(composeArtifact);
  const refreshAccount = useAccountRefresh();

  // The panel is a dialog: it is only mounted in the browser, so it can never
  // interfere with the first render of a page.
  useEffect(() => setMounted(true), []);

  const register = useCallback((next) => {
    setSession(next);
    return () => setSession((current) => (current === next ? null : current));
  }, []);

  const studioId = session?.studio || "general";

  // Saves run one after another, so an older transcript never lands last.
  const persist = useCallback(
    (chat, nextMessages, nextArtifact) => {
      chat.messages = nextMessages;
      chat.artifact = nextArtifact;
      const snapshot = { id: chat.id, messages: nextMessages, artifact: nextArtifact };
      saves.current = saves.current
        .then(() => saveChat(snapshot))
        .then(() => {
          queryClient.invalidateQueries({ queryKey: CHATS_QUERY_KEY });
        })
        .catch(() => toast.error("This chat couldn't be saved to your recent chats."));
    },
    [queryClient]
  );

  // Must stay above the effect that starts a new chat: when both run together,
  // the finished transcript belongs to the chat that is being left.
  useEffect(() => {
    const chat = chatRef.current;
    if (!chat || !messages.length) return;
    if (chat.messages === messages && chat.artifact === artifact) return;
    persist(chat, messages, artifact);
  }, [messages, artifact, persist]);

  const showChat = useCallback((chat) => {
    chatRef.current = chat;
    setChatId(chat.id);
    setMessages(chat.messages);
    setArtifact(chat.artifact);
    setError("");
  }, []);

  const newChat = useCallback(() => showChat(blankChat()), [showChat]);

  const openChat = useCallback(
    async (id) => {
      const leaving = chatRef.current;
      if (leaving?.id === id) return true;
      try {
        await saves.current;
        const saved = await getChat(id);
        // The conversation moved on while this one was loading.
        if (chatRef.current !== leaving || leaving?.pending) return false;
        showChat({ ...saved, pending: false });
        return true;
      } catch {
        toast.error("We couldn't open that chat. Try again.");
        return false;
      }
    },
    [showChat]
  );

  // A new file means a fresh conversation — the old one was about something else.
  useEffect(() => {
    newChat();
  }, [newChat, studioId, session?.label]);

  // A different workspace is a different conversation: the transcript on screen
  // and the list of previous chats both belong to the workspace being left. The
  // first answer only says which workspace this is — it is not a switch, so the
  // conversation on screen stays exactly as it was.
  const previousWorkspace = useRef(null);
  useEffect(
    () =>
      onWorkspaceChange((id) => {
        const previous = previousWorkspace.current;
        previousWorkspace.current = id;
        if (!id || !previous) return;
        newChat();
        queryClient.invalidateQueries({ queryKey: CHATS_QUERY_KEY });
      }),
    [newChat, queryClient]
  );

  // An answer can arrive after its chat was left: it is then saved to that chat
  // rather than shown in the one on screen.
  const addMessages = useCallback(
    (chat, added) => {
      if (chatRef.current === chat) setMessages((current) => [...current, ...added]);
      else persist(chat, [...chat.messages, ...added], chat.artifact);
    },
    [persist]
  );

  const addArtifact = useCallback(
    (chat, made) => {
      if (chatRef.current === chat) setArtifact(made);
      else persist(chat, chat.messages, made);
    },
    [persist]
  );

  const showError = useCallback((chat, message) => {
    if (chatRef.current === chat) setError(message);
  }, []);

  // A finished file the assistant decided to make for the message. The reply
  // already says what it is, so only the file card is added to the conversation.
  const deliver = useCallback(
    async (chat, file) => {
      setComposing(true);
      if (chatRef.current === chat) setArtifact(null);
      try {
        const made = await composeCall({
          data: {
            kind: file.kind,
            workspaceId: getActiveWorkspaceId() || undefined,
            brand: brandKit(),
            flavor: file.flavor || "image",
            prompt: String(file.brief || "").slice(0, 1200),
            context: String(session?.getContext?.() || "").slice(0, 4000),
          },
        });
        addArtifact(chat, made);
      } catch (fileError) {
        showError(chat, fileError?.message || "ReflectIQ couldn't make that file. Try again.");
      } finally {
        setComposing(false);
        refreshAccount();
      }
    },
    [addArtifact, composeCall, refreshAccount, session, showError]
  );

  const send = useCallback(
    async (raw, attachments = []) => {
      const text = String(raw || "").trim();
      if (!text || busy) return;

      const chat = chatRef.current;
      chat.pending = true;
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
            workspaceId: getActiveWorkspaceId() || undefined,
            brand: brandKit(),
            message: text,
            context: String(session?.getContext?.() || "").slice(0, 8000),
            canFormat: Boolean(session?.canFormat),
            history,
            attachments: files.map((file) => ({ file_uri: file.file_uri, name: file.name })),
          },
        });
        addMessages(chat, [
          {
            role: "assistant",
            text: result.reply || "I couldn't put that into words. Try asking again.",
            thinking: Array.isArray(result.thinking) ? result.thinking : [],
            insert: result.insert || "",
            actions: Array.isArray(result.actions) ? result.actions : [],
          },
        ]);
        if (result.file) await deliver(chat, result.file);
      } catch (sendError) {
        showError(chat, sendError?.message || "ReflectIQ couldn't answer. Please try again.");
      } finally {
        chat.pending = false;
        setBusy(false);
        // The plan's credits were spent by this call: show what is left.
        refreshAccount();
      }
    },
    [addMessages, ask, busy, deliver, messages, refreshAccount, session, showError, studioId]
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

      const chat = chatRef.current;
      chat.pending = true;
      setComposing(true);
      setError("");
      setArtifact(null);

      try {
        const result = await composeCall({
          data: {
            kind,
            workspaceId: getActiveWorkspaceId() || undefined,
            brand: brandKit(),
            flavor,
            prompt: prompt.slice(0, 1200),
            context: String(session?.getContext?.() || "").slice(0, 4000),
          },
        });
        addArtifact(chat, result);
        addMessages(chat, [
          { role: "user", text: prompt },
          { role: "assistant", text: result.summary || `Here is your ${kind}.` },
        ]);
        return result;
      } catch (composeError) {
        showError(chat, composeError?.message || "ReflectIQ couldn't make that file. Try again.");
        return null;
      } finally {
        chat.pending = false;
        setComposing(false);
        refreshAccount();
      }
    },
    [addArtifact, addMessages, composeCall, composing, refreshAccount, session, showError]
  );

  const clearArtifact = useCallback(() => setArtifact(null), []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      session,
      messages,
      chatId,
      newChat,
      openChat,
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
      chatId,
      newChat,
      openChat,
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