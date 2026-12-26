import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { PenLine, Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { countWords } from "@/lib/chapters";
import { docToMd, mdToDoc, resolveDoc } from "@/lib/doc-model";
import { convertDocumentToMarkdown } from "@/lib/ai-fns";
import { baseNameOf, readDocumentAsMarkdown } from "@/lib/import-document";
import StudioFrame from "@/components/studio/StudioFrame";
import ChapterMediaPanel from "@/components/studio/ChapterMediaPanel";
import DocsEditor from "@/components/composer/docs/DocsEditor";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

const SNAPSHOT_GAP_MS = 10 * 60 * 1000;

// The chapter composer: one document, its chapters, and the document editor.
// Both the composer page and the chapter page render this, so there is a single
// editor to keep in step.
export default function ChapterComposer({ bookId, chapterId }) {
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState({ title: "", content: "" });
  const [status, setStatus] = useState("saved");
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const bookRef = useRef(null);
  const chaptersRef = useRef([]);
  const activeIdRef = useRef(null);
  const draftRef = useRef({ title: "", content: "" });
  const savedRef = useRef({ title: "", content: "" });
  const snapshotRef = useRef({});
  const convertDocument = useServerFn(convertDocumentToMarkdown);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    let alive = true;
    setChapters(null);
    setLoadError(null);
    setNotFound(false);

    Promise.all([
      backend.entities.Book.get(bookId),
      backend.entities.Chapter.filter({ book_id: bookId }, { sort: "position", limit: 300 }),
    ])
      .then(([loadedBook, page]) => {
        if (!alive) return;
        bookRef.current = loadedBook;
        setBook(loadedBook);

        const list = page?.items || [];
        chaptersRef.current = list;
        setChapters(list);

        const wanted = chapterId ? list.find((item) => item.id === chapterId) : list[0];
        if (chapterId && !wanted) {
          setNotFound(true);
          return;
        }

        if (wanted) {
          const next = {
            title: wanted.title || "",
            content: wanted.content || "",
            content_json: wanted.content_json || null,
            content_format: wanted.content_format || "markdown",
          };
          activeIdRef.current = wanted.id;
          draftRef.current = next;
          savedRef.current = next;
          setActiveId(wanted.id);
          setDraft(next);
          setStatus("saved");
        }
      })
      .catch((error) => {
        if (!alive) return;
        if (error?.status === 404) setNotFound(true);
        else setLoadError(error?.message || "We couldn't open this document.");
      });

    return () => {
      alive = false;
    };
  }, [bookId, chapterId]);

  const syncBook = (list) => {
    const total = list.reduce((sum, chapter) => sum + (chapter.word_count || 0), 0);
    const current = bookRef.current || {};
    if (total === (current.word_count || 0)) return;

    const patch = { word_count: total };
    if (total > 0 && current.status === "draft") patch.status = "writing";

    bookRef.current = { ...current, ...patch };
    setBook(bookRef.current);
    backend.entities.Book.update(bookId, patch).catch(() => {});
  };

  const maybeSnapshot = (id, title, content) => {
    if (!content.trim()) return;
    const now = Date.now();
    if (now - (snapshotRef.current[id] || 0) < SNAPSHOT_GAP_MS) return;
    snapshotRef.current[id] = now;
    backend.entities.ChapterVersion.create({
      chapter_id: id,
      book_id: bookId,
      title,
      content,
      word_count: countWords(content),
    }).catch(() => {});
  };

  const persist = async (id, next) => {
    if (!id) return;
    const title = (next.title || "").trim() || "Untitled chapter";
    const content = next.content || "";
    const word_count = countWords(content);
    const content_json = next.content_json || null;
    const content_format = next.content_format || "markdown";

    setStatus("saving");
    try {
      await backend.entities.Chapter.update(id, { title, content, word_count, content_json, content_format });
      savedRef.current = { title: next.title || "", content, content_json };
      setStatus("saved");

      const updated = chaptersRef.current.map((chapter) =>
        chapter.id === id
          ? { ...chapter, title, content, word_count, content_json, content_format }
          : chapter
      );
      chaptersRef.current = updated;
      setChapters(updated);
      syncBook(updated);
      maybeSnapshot(id, title, content);
    } catch (error) {
      setStatus("error");
    }
  };

  // Autosave: one second after typing stops. A change that leaves the words
  // alone — a typeface, a size, a resized picture — still counts as unsaved.
  useEffect(() => {
    if (!activeId) return;
    const saved = savedRef.current;
    if (
      draft.title === saved.title &&
      draft.content === saved.content &&
      JSON.stringify(draft.content_json || null) === JSON.stringify(saved.content_json || null)
    ) {
      return;
    }

    setStatus("saving");
    const timer = setTimeout(() => {
      persist(activeId, draft);
    }, 1000);
    return () => clearTimeout(timer);
  }, [draft, activeId]);

  const openChapter = (chapter) => {
    if (!chapter || chapter.id === activeIdRef.current) return;

    const leavingId = activeIdRef.current;
    const leaving = draftRef.current;
    const saved = savedRef.current;
    const unsaved =
      leaving.title !== saved.title ||
      leaving.content !== saved.content ||
      JSON.stringify(leaving.content_json || null) !== JSON.stringify(saved.content_json || null);
    if (leavingId && unsaved) persist(leavingId, leaving);

    const next = {
      title: chapter.title || "",
      content: chapter.content || "",
      content_json: chapter.content_json || null,
      content_format: chapter.content_format || "markdown",
    };
    activeIdRef.current = chapter.id;
    draftRef.current = next;
    savedRef.current = next;
    setActiveId(chapter.id);
    setDraft(next);
    setStatus("saved");
  };

  const autoStartedRef = useRef(false);

  const addChapter = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const created = await backend.entities.Chapter.create({
        book_id: bookId,
        title: `Chapter ${chaptersRef.current.length + 1}`,
        content: "",
        position: chaptersRef.current.length,
        word_count: 0,
      });
      const list = [...chaptersRef.current, created];
      chaptersRef.current = list;
      setChapters(list);
      openChapter(created);
    } catch (error) {
      toast.error(error?.message || "We couldn't add a chapter.");
    } finally {
      setCreating(false);
    }
  };

  const duplicateChapter = async (chapter) => {
    if (!chapter) return;
    try {
      const created = await backend.entities.Chapter.create({
        book_id: bookId,
        title: `${chapter.title || "Untitled chapter"} (copy)`,
        content: chapter.content || "",
        content_json: chapter.content_json || null,
        content_format: chapter.content_format || "markdown",
        position: chaptersRef.current.length,
        word_count: chapter.word_count || 0,
        emoji: chapter.emoji || "",
      });
      const list = [...chaptersRef.current, created];
      chaptersRef.current = list;
      setChapters(list);
      openChapter(created);
      syncBook(list);
      toast.success("Chapter duplicated");
    } catch (error) {
      toast.error(error?.message || "We couldn't duplicate that chapter.");
    }
  };

  const renameChapter = async (chapter, title) => {
    const clean = (title || "").trim() || "Untitled chapter";
    const list = chaptersRef.current.map((item) =>
      item.id === chapter.id ? { ...item, title: clean } : item
    );
    chaptersRef.current = list;
    setChapters(list);

    if (chapter.id === activeIdRef.current) {
      const next = { ...draftRef.current, title: clean };
      draftRef.current = next;
      savedRef.current = { ...savedRef.current, title: clean };
      setDraft(next);
    }

    try {
      await backend.entities.Chapter.update(chapter.id, { title: clean });
    } catch (error) {
      toast.error(error?.message || "We couldn't rename that chapter.");
    }
  };

  const setChapterEmoji = async (chapter, emoji) => {
    const list = chaptersRef.current.map((item) => (item.id === chapter.id ? { ...item, emoji } : item));
    chaptersRef.current = list;
    setChapters(list);
    try {
      await backend.entities.Chapter.update(chapter.id, { emoji });
    } catch (error) {
      toast.error(error?.message || "We couldn't save that emoji.");
    }
  };

  const reorderChapters = async (from, to) => {
    const list = [...chaptersRef.current];
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return;

    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    const renumbered = list.map((item, position) => ({ ...item, position }));
    chaptersRef.current = renumbered;
    setChapters(renumbered);

    try {
      await backend.entities.Chapter.bulkUpdate(
        renumbered.map((item) => ({ id: item.id, position: item.position }))
      );
    } catch {
      toast.error("We couldn't reorder the chapters.");
    }
  };

  // File → Open: a file from the device becomes a new chapter. Word,
  // Markdown, text and HTML files are read here; a PDF or any other format the
  // browser cannot open is sent to the document converter, so its real words
  // arrive instead of its raw bytes.
  const importFile = async (file) => {
    const text = await readDocumentAsMarkdown(file, {
      convertDocument: async (document) => {
        const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: document });
        const { text: converted } = await convertDocument({
          data: { file_uri, filename: document.name },
        });
        return converted;
      },
    });

    if (!text.trim()) throw new Error("That file has no readable text.");

    const title = baseNameOf(file.name) || "Imported chapter";
    const created = await backend.entities.Chapter.create({
      book_id: bookId,
      title,
      content: text,
      position: chaptersRef.current.length,
      word_count: countWords(text),
    });

    const list = [...chaptersRef.current, created];
    chaptersRef.current = list;
    setChapters(list);
    openChapter(created);
    syncBook(list);
    toast.success("File opened as a new chapter");
  };

  const deleteChapter = async (id) => {
    const targetId = typeof id === "string" ? id : activeIdRef.current;
    const list = chaptersRef.current;
    const index = list.findIndex((item) => item.id === targetId);
    if (index < 0) return;
    const chapter = list[index];

    try {
      await backend.entities.Chapter.delete(chapter.id);

      const remaining = list
        .filter((item) => item.id !== chapter.id)
        .map((item, position) => ({ ...item, position }));
      chaptersRef.current = remaining;
      setChapters(remaining);

      if (remaining.length) {
        backend.entities.Chapter.bulkUpdate(remaining.map((item) => ({ id: item.id, position: item.position }))).catch(() => {});
      }

      if (chapter.id === activeIdRef.current) {
        const nextChapter = remaining[Math.min(index, remaining.length - 1)] || null;
        const next = nextChapter
          ? {
              title: nextChapter.title || "",
              content: nextChapter.content || "",
              content_json: nextChapter.content_json || null,
              content_format: nextChapter.content_format || "markdown",
            }
          : { title: "", content: "", content_json: null, content_format: "markdown" };
        activeIdRef.current = nextChapter ? nextChapter.id : null;
        draftRef.current = next;
        savedRef.current = next;
        setActiveId(nextChapter ? nextChapter.id : null);
        setDraft(next);
      }

      syncBook(remaining);
      toast.success("Chapter deleted");
    } catch (error) {
      toast.error(error?.message || "We couldn't delete that chapter.");
    }
  };

  const moveChapter = async (direction) => {
    const list = [...chaptersRef.current];
    const index = list.findIndex((item) => item.id === activeIdRef.current);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) {
      toast("That chapter is already at the edge of the document");
      return;
    }

    [list[index], list[target]] = [list[target], list[index]];
    const renumbered = list.map((item, position) => ({ ...item, position }));
    chaptersRef.current = renumbered;
    setChapters(renumbered);

    try {
      await backend.entities.Chapter.bulkUpdate(renumbered.map((item) => ({ id: item.id, position: item.position })));
    } catch (error) {
      toast.error("We couldn't reorder the chapters.");
    }
  };

  const insertImage = (markdown) =>
    setDraft((current) => {
      const doc = resolveDoc(current.content, current.content_json);
      const content_json = { ...doc, content: [...doc.content, ...mdToDoc(markdown).content] };
      return { ...current, content: docToMd(content_json), content_json, content_format: "doc" };
    });

  // A document with no chapter yet opens straight into its first one.
  useEffect(() => {
    if (book && chapters && chapters.length === 0 && !creating && !autoStartedRef.current) {
      autoStartedRef.current = true;
      addChapter();
    }
  });

  if (notFound) {
    return (
      <StudioFrame title="Composer">
        <EmptyState
          icon={PenLine}
          title="This chapter isn't here"
          description="It may have been deleted, or it belongs to another document."
        >
          <Button asChild className="btn-brand h-11 rounded-full px-4 text-sm font-semibold">
            <Link to="/composer/$bookId" params={{ bookId }}>
              Back to the composer
            </Link>
          </Button>
        </EmptyState>
      </StudioFrame>
    );
  }

  if (loadError) {
    return (
      <StudioFrame title="Composer">
        <ErrorState title="We couldn't open the composer" message={loadError} />
      </StudioFrame>
    );
  }

  if (!book || chapters === null) {
    return (
      <StudioFrame title="Composer">
        <LoadingState rows={3} label="Opening your document" />
      </StudioFrame>
    );
  }

  const totalWords = chapters.reduce((sum, chapter) => sum + (chapter.word_count || 0), 0);

  if (!chapters.length) {
    return (
      <StudioFrame title={book.title}>
        <LoadingState rows={3} label="Opening your document" />
      </StudioFrame>
    );
  }

  return (
    <StudioFrame
      flush
      title={book.title}
      subtitle={`${totalWords.toLocaleString("en-US")} words · ${chapters.length} ${
        chapters.length === 1 ? "chapter" : "chapters"
      }`}
    >
      <DocsEditor
        key={activeId}
        book={book}
        chapterId={activeId}
        draft={draft}
        onChange={setDraft}
        status={status}
        onSaveNow={() => persist(activeId, draft)}
        onRestoreVersion={(version) =>
          setDraft((current) => ({
            ...current,
            title: version.title || current.title,
            content: version.content || "",
            content_json: mdToDoc(version.content || ""),
            content_format: "doc",
          }))
        }
        media={<ChapterMediaPanel book={book} onInsertImage={insertImage} />}
        chapters={chapters}
        activeChapterId={activeId}
        onSelectChapter={openChapter}
        onAddChapter={addChapter}
        onDeleteChapter={deleteChapter}
        onMoveChapter={moveChapter}
        onImportFile={importFile}
        onDuplicateChapter={duplicateChapter}
        onRenameChapter={renameChapter}
        onEmojiChapter={setChapterEmoji}
        onReorderChapters={reorderChapters}
      />
    </StudioFrame>
  );
}