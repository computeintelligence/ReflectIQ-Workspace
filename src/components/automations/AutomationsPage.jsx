import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import DeleteDialog from "@/components/automations/dialogs/DeleteDialog";
import RenameDialog from "@/components/automations/dialogs/RenameDialog";
import SettingsDialog from "@/components/automations/dialogs/SettingsDialog";
import HeroActions from "@/components/automations/HeroActions";
import AutomationList from "@/components/automations/list/AutomationList";
import { labelsIn } from "@/components/automations/list/filters";
import Overview from "@/components/automations/overview/Overview";
import PromptCard from "@/components/automations/PromptCard";
import RunHistory from "@/components/automations/runs/RunHistory";
import TemplateGallery from "@/components/automations/templates/TemplateGallery";
import TemplateGrid from "@/components/automations/templates/TemplateGrid";
import useAutomationActions from "@/components/automations/useAutomationActions";
import EmptyState from "@/components/EmptyState";
import PageHero from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { keys, listAutomations } from "@/lib/automations/client";
import { TEMPLATES } from "@/lib/automations/templates";

const LATE_MS = 5 * 60000;
const TABS = [["list", "Automations"], ["runs", "Run history"], ["templates", "Templates"]];
const TAB = "h-9 rounded-full px-3.5 text-[13px] text-ink-muted data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-soft sm:px-5";

export default function AutomationsPage() {
  const [tab, setTab] = useState("list");
  const [dialog, setDialog] = useState(null);
  const actions = useAutomationActions();
  const { data: automations, isPending, isError, refetch } = useQuery({ queryKey: keys.all, queryFn: listAutomations, refetchInterval: 30000 });

  const late = (automations || []).some((item) => item.active && item.next_run_at && Date.now() - new Date(item.next_run_at) > LATE_MS);
  const starting = actions.create.isPending;
  const closeDialog = () => setDialog(null);

  return (
    <div className="space-y-6">
      <PageHero lead="Your" title="automations" subtitle="Connect your forms, documents, email and apps, and let the routine work happen by itself.">
        <HeroActions create={actions.create} importFile={actions.importFile} />
      </PageHero>

      <PromptCard onCreated={actions.open} />

      {late && (
        <p role="alert" className="flex items-start gap-3 rounded-3xl bg-amber-500/10 p-4 text-[13px] leading-relaxed text-ink ring-1 ring-amber-500/30">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.6} aria-hidden="true" />
          Some scheduled runs are late: the background runner can't reach the app. They will catch up once it can.
        </p>
      )}

      {isPending && <div role="status" className="h-48 animate-pulse rounded-3xl bg-muted" aria-label="Loading automations" />}
      {isError && !automations && (
        <EmptyState icon={AlertTriangle} title="We couldn't load your automations" description="Check your connection, then try again.">
          <Button onClick={() => refetch()} className="rounded-full">Try again</Button>
        </EmptyState>
      )}

      {automations?.length > 0 && (
        <>
          <Overview automations={automations} />
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="h-11 max-w-full rounded-full bg-muted/80 p-1">
              {TABS.map(([id, label]) => <TabsTrigger key={id} value={id} className={TAB}>{label}</TabsTrigger>)}
            </TabsList>
            <TabsContent value="list" className="mt-4 space-y-8">
              <AutomationList automations={automations} actions={actions} onDialog={(kind, items) => setDialog({ kind, items })} />
              <section aria-labelledby="automation-templates">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="automation-templates" className="text-[18px] font-medium tracking-[-0.01em] text-ink">Start from a template</h2>
                  <button type="button" onClick={() => setTab("templates")} className="h-9 rounded-full px-4 text-[13px] text-ink ring-1 ring-line/80 transition-colors hover:bg-muted">View all templates</button>
                </div>
                <TemplateGrid templates={TEMPLATES.slice(0, 3)} busy={starting} onPick={actions.startFrom} />
              </section>
            </TabsContent>
            <TabsContent value="runs" className="mt-4"><RunHistory automations={automations} actions={actions} /></TabsContent>
            <TabsContent value="templates" className="mt-4"><TemplateGallery busy={starting} onPick={actions.startFrom} /></TabsContent>
          </Tabs>
        </>
      )}

      {!isPending && !automations?.length && (
        <section aria-labelledby="first-template">
          <h2 id="first-template" className="mb-4 text-[18px] font-medium tracking-[-0.01em] text-ink">Pick a template to begin</h2>
          <TemplateGallery busy={starting} onPick={actions.startFrom} />
        </section>
      )}

      {dialog?.kind === "rename" && <RenameDialog automation={dialog.items[0]} onClose={closeDialog} onSaved={actions.refresh} />}
      {dialog?.kind === "settings" && <SettingsDialog automation={dialog.items[0]} knownLabels={labelsIn(automations || [])} onClose={closeDialog} onSaved={actions.refresh} />}
      {dialog?.kind === "delete" && <DeleteDialog items={dialog.items} onClose={closeDialog} onConfirm={(items) => actions.bulk.mutate({ action: "delete", items })} />}
    </div>
  );
}
