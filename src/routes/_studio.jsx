import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";

// Writing and design studios take over the whole window: they carry their own
// toolbar and tool rail instead of the workspace sidebar.
export const Route = createFileRoute("/_studio")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: StudioLayout,
});

function StudioLayout() {
  return <Outlet />;
}