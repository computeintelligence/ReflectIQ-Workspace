import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import AutomationEditor from "@/components/automations/editor/AutomationEditor";
import { Button } from "@/components/ui/button";
import { getAutomation, keys } from "@/lib/automations/client";

export const Route = createFileRoute("/_studio/automations/$automationId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Automation editor — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({ run: typeof search.run === "string" ? search.run : undefined }),
  component: AutomationEditorPage,
});

function AutomationEditorPage() {
  const { automationId } = Route.useParams();
  const { run } = Route.useSearch();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: keys.one(automationId), queryFn: () => getAutomation(automationId), gcTime: 0 });

  if (isPending) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-canvas text-ink-muted" role="status">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <span className="sr-only">Opening the automation</span>
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-canvas p-4">
        <EmptyState icon={AlertTriangle} title={isError ? "We couldn't open this automation" : "This automation doesn't exist"} description={isError ? "Check your connection, then try again." : "It may have been deleted."}>
          {isError && <Button onClick={() => refetch()}>Try again</Button>}
          <Button asChild variant="outline"><Link to="/automations">All automations</Link></Button>
        </EmptyState>
      </div>
    );
  }
  return <AutomationEditor key={automationId} automation={data} initialRun={run} />;
}
