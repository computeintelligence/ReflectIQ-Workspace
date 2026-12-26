import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/components/designstudio/Dashboard";

const TABS = ["home", "projects", "templates", "brand", "assets", "audio"];

// The design studio's home, inside the workspace frame. The editor itself takes
// over the whole window.
export const Route = createFileRoute("/_authed/design/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Design Studio — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({ tab: TABS.includes(search.tab) ? search.tab : "home" }),
  component: DesignHome,
});

function DesignHome() {
  const { tab } = Route.useSearch();
  return <Dashboard tab={tab} />;
}
