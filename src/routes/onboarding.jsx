import { createFileRoute } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import OnboardingPage from "@/components/account/OnboardingPage";

// The first-run setup, outside the app shell: choose an account type, then fill in
// that account's details. Every other signed-in page sends a new account here.
export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: OnboardingPage,
  head: () => ({ meta: [{ title: "Set up your account — ReflectIQ Workspace" }] }),
});
