import { createFileRoute } from "@tanstack/react-router";
import PageHero from "@/components/PageHero";
import TeamPanel from "@/components/teams/TeamPanel";

export const Route = createFileRoute("/_authed/teams")({
  ssr: false,
  head: () => ({ meta: [{ title: "Teams — ReflectIQ Workspace" }] }),
  component: TeamsPage,
});

function TeamsPage() {
  return (
    <div className="w-full space-y-6">
      <PageHero
        lead="Your"
        title="team"
        subtitle="Invite the people you work with and decide what each of them can do."
      />
      <TeamPanel />
    </div>
  );
}
