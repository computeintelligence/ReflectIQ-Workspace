import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/components/designstudio/Dashboard";

const TABS = ["home", "projects", "templates", "brand", "assets", "audio"];

// The design studio's home. It takes over the whole window with its own rail,
// like the editor does, so the workspace menu is out of the way.
export const Route = createFileRoute("/_studio/design/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Design Studio — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({ tab: TABS.includes(search.tab) ? search.tab : "home" }),
  component: DesignHome,
});

function DesignHome() {
  const { tab } = Route.useSearch();
  return <Dashboard tab={tab} />;
}
