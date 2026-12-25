import { createFileRoute } from "@tanstack/react-router";
import AutomationsPage from "@/components/automations/AutomationsPage";

export const Route = createFileRoute("/_authed/automations/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Automations — ReflectIQ Workspace" }] }),
  component: AutomationsPage,
});
