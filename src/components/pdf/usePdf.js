import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { fetchPrivateFile } from "@/lib/download";
import { savePdf } from "@/lib/pdf/files";

const SAVE_AFTER = 2500;

// One open PDF: loading it, running changes one after another, and saving.
export default function usePdf(fileId) {
  const [record, setRecord] = useState(null);
  const [doc, setDoc] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  // Which pages to draw again: one number for the whole file, one per page.
  const [version, setVersion] = useState({ all: 0, pages: {} });
  const [saving, setSaving] = useState("saved");
  const live = useRef({ doc: null, record: null, bytes: null, queue: Promise.resolve(), timer: null, saving: null, stamp: 0 });

  const open = useCallback(async (password) => {
    try {
      const { pdfEngine } = await import("@/lib/pdf/browser");
      const engine = await pdfEngine();
      const opened = engine.open(live.current.bytes, password);
      live.current.doc = opened;
      setDoc(opened);
      setState("ready");
      return true;
    } catch (problem) {
      if (problem.code === "password") {
        setState("locked");
        if (password) throw problem;
        return false;
      }
      setError(problem?.message || "We couldn't open that PDF.");
      setState("failed");
      return false;
    }
  }, []);

  const save = useCallback(async () => {
    const now = live.current;
    clearTimeout(now.timer);
    if (now.saving) await now.saving.catch(() => {});
    if (!now.doc?.dirty) return true;
    now.saving = (async () => {
      setSaving("saving");
      const { stamp } = now;
      const bytes = now.doc.save();
      now.doc.dirty = false;
      try {
        now.record = await savePdf(now.record, bytes);
        setRecord(now.record);
        setSaving(now.stamp === stamp ? "saved" : "waiting");
        return true;
      } catch {
        now.doc.dirty = true;
        setSaving("failed");
        toast.error("Your changes aren't saved yet. Check your connection and press Save.");
        return false;
      }
    })();
    return now.saving.finally(() => {
      now.saving = null;
    });
  }, []);

  useEffect(() => {
    let alive = true;
    const now = live.current;
    backend.entities.DocFile.get(fileId)
      .then(async (found) => {
        if (found.kind !== "pdf" || !found.file_uri) throw Object.assign(new Error(), { status: 404 });
        const blob = await fetchPrivateFile(found.file_uri);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (!alive) return;
        now.record = found;
        now.bytes = bytes;
        setRecord(found);
        await open();
        if (!alive) {
          now.doc?.close();
          now.doc = null;
        }
      })
      .catch((problem) => {
        if (!alive) return;
        setError(problem?.status === 404 ? "It may have been deleted, or it belongs to another workspace." : problem?.message || "We couldn't open that PDF.");
        setState("failed");
      });
    return () => {
      alive = false;
      // The last change is written on the way out, then the memory is let go.
      save().finally(() => {
        now.doc?.close();
        now.doc = null;
      });
    };
  }, [fileId, open, save]);

  useEffect(() => {
    const warn = (event) => {
      if (live.current.doc?.dirty || live.current.saving) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // Every edit runs in turn. `page` says which page to draw again; leave it out
  // when the pages themselves changed.
  const run = useCallback((make, page) => {
    const now = live.current;
    const job = now.queue.then(async () => {
      if (!now.doc) return undefined;
      const { generation } = now.doc;
      try {
        const result = await make(now.doc);
        if (now.doc.dirty) {
          now.stamp += 1;
          setSaving("waiting");
          clearTimeout(now.timer);
          now.timer = setTimeout(save, SAVE_AFTER);
        }
        return result;
      } catch (problem) {
        toast.error(problem?.code ? problem.message : "We couldn't make that change, so nothing was altered.");
        if (!problem?.code) console.error(problem);
        // A failed change put the file back, so every page is drawn from it again.
        setVersion((v) => ({ all: v.all + 1, pages: {} }));
        return undefined;
      } finally {
        setVersion((v) => (page === undefined || now.doc?.generation !== generation ? { all: v.all + 1, pages: {} } : { ...v, pages: { ...v.pages, [page]: (v.pages[page] || 0) + 1 } }));
      }
    });
    now.queue = job.catch(() => {});
    return job;
  }, [save]);

  const rename = async (title) => {
    const next = title.trim() || "Document";
    setRecord((now) => ({ ...now, title: next }));
    live.current.record = { ...live.current.record, title: next };
    try {
      await backend.entities.DocFile.update(fileId, { title: next });
    } catch {
      toast.error("We couldn't rename that file.");
    }
  };

  return { record, doc, state, error, version, saving, run, save, open, rename };
}
