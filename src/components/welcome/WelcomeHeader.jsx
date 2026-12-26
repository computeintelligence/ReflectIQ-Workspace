import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";

export default function WelcomeHeader({ signedIn, enter }) {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
      <BrandLogo size={34} />

      <div className="flex items-center gap-1.5 sm:gap-2">
        {!signedIn && (
          <Button
            asChild
            variant="ghost"
            className="h-10 rounded-full px-3 text-sm font-medium text-ink hover:bg-surface/70 sm:px-4"
          >
            <Link to="/login">Log in</Link>
          </Button>
        )}
        <Button asChild className="btn-brand h-10 rounded-full px-4 text-sm font-medium">
          <Link to={enter}>
            {signedIn ? "Open workspace" : "Get started"}
            <ArrowRight className="ml-1.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </header>
  );
}