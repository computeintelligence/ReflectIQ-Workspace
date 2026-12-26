import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import LoadingState from "@/components/LoadingState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import FileCard from "@/components/files/FileCard";
import SearchField from "@/components/files/SearchField";
import Section from "@/components/files/Section";
import useFileList from "@/components/files/useFileList";
import { Button } from "@/components/ui/button";
import { createDoc, docPath } from "@/lib/office";

const FEW = 8;

// The page of one kind of file: start a new one, or open one from the list.
// Storage reads the same records, so anything made here shows up there.
export default function DocGrid({ kind, title, subtitle, createLabel, icon: Icon }) {
  const navigate = useNavigate();
  const { files, setFiles, menu } = useFileList();
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.filter({ kind }, { sort: "-updated_date", limit: 200 })
      .then((page) => alive && setFiles(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    return () => {
      alive = false;
    };
  }, [kind, setFiles]);

  const create = async () => {
    if (creating) return;
    setCreating(true);
    try {
      navigate({ to: docPath(await createDoc(kind)) });
    } catch (problem) {
      toast.error(problem?.message || "We couldn't create that file.");
    } finally {
      setCreating(false);
    }
  };

  const createButton = (
    <Button onClick={create} disabled={creating} className={HERO_BUTTON}>
      {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {createLabel}
    </Button>
  );
  const matching = (files || []).filter((file) => (file.title || "Untitled").toLowerCase().includes(query.trim().toLowerCase()));
  const shown = all || query ? matching : matching.slice(0, FEW);
  const name = title.toLowerCase();

  return (
    <div className="space-y-9">
      <PageHero lead="Your" title={name} subtitle={subtitle}>{createButton}</PageHero>

      {error && <ErrorState title="We couldn't load these files" message={error} />}
      {!error && files === null && <LoadingState rows={3} label="Loading your files" />}
      {files?.length === 0 && <EmptyState icon={Icon} title={`No ${name} yet`} description="Create your first one. It saves by itself and appears in Storage.">{createButton}</EmptyState>}

      {files?.length > 0 && (
        <Section title="Recent" total={files.length} few={FEW} all={all} onAll={setAll} tools={files.length > 4 && <SearchField value={query} onChange={setQuery} label={`Search ${name}`} />}>
          {!shown.length && <p className="py-10 text-center text-[13.5px] text-ink-muted">Nothing is called “{query}”.</p>}
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {shown.map((file) => <li key={file.id} className="min-w-0"><FileCard file={file} {...menu} /></li>)}
          </ul>
        </Section>
      )}
    </div>
  );
}
