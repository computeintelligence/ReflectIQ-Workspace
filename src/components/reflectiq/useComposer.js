import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useReflectIQ } from "@/components/reflectiq/reflectiq-context";
import { detectFileRequest } from "@/lib/reflectiq-intent";

const DRAFT_KEY = "reflectiq.draft";
const MAX_FILES = 6;

const forgetDraft = () => {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing stored to clear.
  }
};

// What a message box does, whichever way it is drawn: the words, the attached
// files, sending, and turning the words into a finished file.
export default function useComposer({ initialPrompt } = {}) {
  const { session, send, compose, busy, composing } = useReflectIQ();
  const [draft, setText] = useState(initialPrompt || "");
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const field = useRef(null);
  const working = busy || composing;

  // A prompt handed over from the home page: restored on mount (the route can
  // remount once auth resolves) and dropped as soon as the author edits or
  // sends it, so it never comes back on a later visit.
  useEffect(() => {
    if (initialPrompt) return;
    try {
      const handedOver = sessionStorage.getItem(DRAFT_KEY);
      if (handedOver) setText(handedOver);
    } catch {
      // No stored prompt to restore.
    }
  }, [initialPrompt]);

  const setDraft = (value) => {
    setText(value);
    forgetDraft();
  };

  const focus = () => {
    const node = field.current;
    if (!node) return;
    node.focus();
    node.setSelectionRange?.(node.value.length, node.value.length);
  };

  // Files attached here are read as part of the question.
  const attach = async (event) => {
    const picked = Array.from(event.target.files || []).slice(0, 4);
    event.target.value = "";
    if (!picked.length) return;
    setUploading(true);
    try {
      const uploaded = await Promise.all(
        picked.map(async (file) => {
          const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file });
          return { name: file.name, file_uri, type: file.type };
        })
      );
      setFiles((current) => [...current, ...uploaded].slice(0, MAX_FILES));
    } catch {
      toast.error("That file didn't upload — try again.");
    } finally {
      setUploading(false);
    }
  };
  const detach = (index) => setFiles((current) => current.filter((_, position) => position !== index));

  const canSend = Boolean(draft.trim() || files.length) && !working && !uploading;
  const submit = () => {
    if (!canSend) return;
    const text = draft.trim();
    const attached = files;
    setFiles([]);
    setDraft("");

    // On its own page nothing is open, so a request that names a format is
    // designed and delivered straight away instead of only being discussed.
    const wanted = !attached.length && !session ? detectFileRequest(text) : null;
    if (wanted) compose(wanted.kind, text, wanted.flavor);
    else send(text || "What should I know about the attached file?", attached);
  };

  const create = (kind, flavor) => {
    if (!draft.trim()) {
      toast("Type what the file should be about, then pick a format");
      focus();
      return;
    }
    compose(kind, draft, flavor);
    setDraft("");
    setFiles([]);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return { session, draft, setDraft, files, attach, detach, uploading, full: files.length >= MAX_FILES, working, canSend, submit, create, field, focus, onKeyDown };
}
