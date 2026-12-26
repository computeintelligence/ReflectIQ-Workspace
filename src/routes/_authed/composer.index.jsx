import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import DocCardPreview from "@/components/composer/DocCardPreview";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import FileCard from "@/components/files/FileCard";
import SearchField from "@/components/files/SearchField";
import Section from "@/components/files/Section";
import useFileList from "@/components/files/useFileList";
import LoadingState from "@/components/LoadingState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { createDocument as createDocumentRecord } from "@/lib/documents";
import { relativeTime } from "@/lib/format";
import { htmlToMd } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/composer/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Documents — ReflectIQ Workspace" }] }),
  component: ComposerHome,
});

const FEW_TEMPLATES = 4;
const FEW_DOCUMENTS = 8;

const firstChapters = async (ids) => {
  const { items } = await backend.entities.Chapter.filter({ book_id: { $in: ids } }, { sort: "position", limit: 1000 });
  const first = {};
  for (const chapter of items) first[chapter.book_id] ??= chapter.content || "";
  return first;
};

function TemplateCard({ name, blurb, text, accent, onClick, disabled, className }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn("card-premium flex h-full w-full flex-col overflow-hidden text-left disabled:opacity-60", className)}>
      <span className="block h-32 w-full overflow-hidden"><DocCardPreview title={text === undefined ? "" : name} text={text} accent={accent} /></span>
      <span className="block p-3">
        <span className="block truncate text-[13.5px] font-medium text-ink">{name}</span>
        <span className="line-clamp-2 text-[12px] leading-snug text-ink-muted">{blurb}</span>
      </span>
    </button>
  );
}

function ComposerHome() {
  const navigate = useNavigate();
  const { files: documents, setFiles: setDocuments, menu } = useFileList();
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [previews, setPreviews] = useState({});
  const [allTemplates, setAllTemplates] = useState(false);
  const [allDocuments, setAllDocuments] = useState(false);
  const [query, setQuery] = useState("");
  const templates = useMemo(() => DOC_TEMPLATES.map((template) => ({ ...template, markdown: htmlToMd(template.html) })), []);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 200 })
      .then(async (page) => {
        // Designs are kept as books too; they are listed in the Design Studio.
        const items = (page?.items || []).filter((item) => !item.design?.owned);
        if (!alive) return;
        setDocuments(items);
        // The cards still work without a picture of the text.
        const first = items.length ? await firstChapters(items.map((item) => item.id)).catch(() => ({})) : {};
        if (alive) setPreviews(first);
      })
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    return () => {
      alive = false;
    };
  }, [setDocuments]);

  const create = async (template) => {
    setCreating(true);
    try {
      const document = await createDocumentRecord(template ? { title: template.name } : undefined);
      if (template) {
        await backend.entities.Chapter.create({
          book_id: document.id,
          title: template.name,
          content: template.markdown,
          content_format: "markdown",
          position: 0,
          word_count: template.markdown.split(/\s+/).filter(Boolean).length,
        });
      }
      navigate({ to: "/composer/$bookId", params: { bookId: document.id } });
    } catch (problem) {
      toast.error(problem?.message || "We couldn't create that document.");
    } finally {
      setCreating(false);
    }
  };

  const addCopy = (copy) => {
    menu.onAdd(copy);
    firstChapters([copy.id]).then((first) => setPreviews((now) => ({ ...now, ...first })), () => {});
  };

  const newButton = (
    <Button type="button" onClick={() => create()} disabled={creating} className={HERO_BUTTON}>
      {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
      New document
    </Button>
  );
  const matching = (documents || []).filter((item) => (item.title || "Untitled").toLowerCase().includes(query.trim().toLowerCase()));
  const shown = allDocuments || query ? matching : matching.slice(0, FEW_DOCUMENTS);

  return (
    <div className="space-y-10">
      <PageHero lead="Your" title="documents" subtitle="Write, format and proofread with AI beside you. Everything saves by itself, with every version kept.">{newButton}</PageHero>

      <Section title="Start from a template" total={templates.length} few={FEW_TEMPLATES} all={allTemplates} onAll={setAllTemplates} noun="templates">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-5">
          <li><TemplateCard name="Blank document" blurb="Start from scratch" accent="#9CA3AF" onClick={() => create()} disabled={creating} /></li>
          {(allTemplates ? templates : templates.slice(0, FEW_TEMPLATES)).map((template, index) => (
            <li key={template.id} className={cn(!allTemplates && index === 3 && "max-sm:hidden")}>
              <TemplateCard name={template.name} blurb={template.blurb} text={template.markdown} accent={template.accent} onClick={() => create(template)} disabled={creating} />
            </li>
          ))}
        </ul>
      </Section>

      {!documents && !error && <LoadingState rows={3} label="Loading your documents" />}
      {error && <ErrorState title="We couldn't load your documents" message={error} />}
      {documents?.length === 0 && <EmptyState icon={FileText} title="No documents yet" description="Create a document and it opens straight in the editor.">{newButton}</EmptyState>}

      {documents?.length > 0 && (
        <Section title="Recent documents" total={documents.length} few={FEW_DOCUMENTS} all={allDocuments} onAll={setAllDocuments} tools={documents.length > 4 && <SearchField value={query} onChange={setQuery} label="Search documents" />}>
          {!shown.length && <p className="py-10 text-center text-[13.5px] text-ink-muted">Nothing is called “{query}”.</p>}
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {shown.map((document) => (
              <li key={document.id} className="min-w-0">
                <FileCard
                  file={document}
                  type="document"
                  preview={<DocCardPreview title={document.title} text={previews[document.id]} />}
                  meta={`${relativeTime(document.updated_date)}${document.word_count ? ` · ${document.word_count.toLocaleString("en-US")} words` : ""}`}
                  {...menu}
                  onAdd={addCopy}
                />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
