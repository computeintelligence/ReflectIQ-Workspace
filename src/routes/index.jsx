import { createFileRoute } from "@tanstack/react-router";
import WelcomeHeader from "@/components/welcome/WelcomeHeader";
import HeroSection from "@/components/welcome/HeroSection";
import ShowcaseSection from "@/components/welcome/ShowcaseSection";
import StudioGrid from "@/components/welcome/StudioGrid";
import ReflectIQBand from "@/components/welcome/ReflectIQBand";
import WelcomeFooter from "@/components/welcome/WelcomeFooter";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ReflectIQ Workspace — One place for everything you make" },
      {
        name: "description",
        content:
          "Documents, spreadsheets, presentations, forms, design and PDFs in one workspace, with the ReflectIQ assistant working alongside you.",
      },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const signedIn = !isLoadingAuth && isAuthenticated;
  const enter = signedIn ? "/home" : "/register";

  return (
    <div className="relative min-h-[100svh] overflow-hidden bg-canvas">
      <div aria-hidden="true" className="lavender-wash pointer-events-none absolute inset-0" />

      <WelcomeHeader signedIn={signedIn} enter={enter} />

      <main className="relative">
        <HeroSection signedIn={signedIn} enter={enter} />
        <ShowcaseSection enter={enter} />
        <StudioGrid enter={enter} />
        <ReflectIQBand signedIn={signedIn} enter={enter} />
      </main>

      <WelcomeFooter />
    </div>
  );
}