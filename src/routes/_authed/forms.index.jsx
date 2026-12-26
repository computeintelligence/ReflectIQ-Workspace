import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import ErrorState from "@/components/ErrorState";
import LoadingState from "@/components/LoadingState";
import PageHero, { HERO_BUTTON } from "@/components/PageHero";
import useFileList from "@/components/files/useFileList";
import FormTemplateBrowser from "@/components/forms/FormTemplateBrowser";
import FormsList from "@/components/forms/FormsList";
import { Button } from "@/components/ui/button";
import { createDoc, docPath } from "@/lib/office";
import { listFormStats } from "@/lib/office-fns";

export const Route = createFileRoute("/_authed/forms/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Forms — ReflectIQ Workspace" }] }),
  component: FormsPage,
});

function FormsPage() {
  const navigate = useNavigate();
  const loadStats = useServerFn(listFormStats);
  const { files: forms, setFiles: setForms, menu } = useFileList();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    backend.entities.DocFile.filter({ kind: "form" }, { sort: "-updated_date", limit: 200 })
      .then((page) => alive && setForms(page.items || []))
      .catch((problem) => alive && setError(problem?.message || "Try again in a moment."));
    loadStats().then((result) => alive && setStats(result), () => {});
    return () => {
      alive = false;
    };
  }, [loadStats, setForms]);

  const create = async (template) => {
    if (busy) return;
    setBusy(true);
    try {
      const record = await createDoc("form", { title: template?.name || "Untitled form", snapshot: template?.schema || { display: "form", components: [] } });
      navigate({ to: docPath(record) });
    } catch (problem) {
      toast.error(problem?.message || "We couldn't create that form.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-10">
      <PageHero lead="Your" title="forms" subtitle="Build a form, share its link with anyone, and see the answers as they arrive.">
        <Button onClick={() => create(null)} disabled={busy} className={HERO_BUTTON}><Plus className="h-4 w-4" aria-hidden="true" />{busy ? "Creating…" : "New form"}</Button>
      </PageHero>
      <FormTemplateBrowser onOpen={create} busy={busy} />
      {error && <ErrorState title="We couldn't load your forms" message={error} />}
      {!error && forms === null && <LoadingState rows={3} label="Loading your forms" />}
      {forms?.length > 0 && <FormsList forms={forms} stats={stats} menu={menu} />}
    </div>
  );
}
