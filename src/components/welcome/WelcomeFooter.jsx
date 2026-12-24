import BrandLogo from "@/components/BrandLogo";
import { BRAND_TAGLINE } from "@/lib/brand";

export default function WelcomeFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-5 pb-10 pt-14 sm:px-8">
      <div className="brand-hairline h-px w-full" aria-hidden="true" />
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BrandLogo size={28} />
        <p className="text-xs text-ink-muted">
          {BRAND_TAGLINE} · documents, data, decks and design.
        </p>
      </div>
    </footer>
  );
}