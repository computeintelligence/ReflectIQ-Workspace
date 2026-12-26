import { Link } from "@tanstack/react-router";
import AiMark from "@/components/reflectiq/AiMark";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import BrandPlate from "@/components/welcome/BrandPlate";
import { BRAND_IMAGES, BRAND_TAGLINE } from "@/lib/brand";

export default function HeroSection({ signedIn, enter }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14 lg:pt-16">
      <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-xs text-ink-muted shadow-soft ring-1 ring-line/60">
            <AiMark className="h-3.5 w-3.5 text-ink" strokeWidth={1.6} aria-hidden="true" />
            {BRAND_TAGLINE}
          </span>

          <h1 className="mt-5 font-display text-[2.3rem] font-medium leading-[1.05] tracking-[-0.025em] text-ink sm:text-[3.1rem]">
            <span className="text-ink-muted">One workspace for</span> everything you make
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-[17px]">
            Documents, spreadsheets, presentations, forms, design and PDFs — kept together, saved
            automatically, and open to ReflectIQ whenever you want a second pair of hands.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              className="btn-brand h-12 w-full rounded-full px-6 text-[15px] font-medium sm:w-auto"
            >
              <Link to={enter}>
                {signedIn ? "Open your workspace" : "Create your workspace"}
                <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </Button>
            {!signedIn && (
              <Button
                asChild
                variant="outline"
                className="h-12 w-full rounded-full border-line bg-surface px-6 text-[15px] font-medium text-ink hover:bg-canvas sm:w-auto"
              >
                <Link to="/login">I already have an account</Link>
              </Button>
            )}
          </div>

          <p className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
            <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.6} aria-hidden="true" />
            Email or Google sign-in. Your files stay private to you.
          </p>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[2.5rem] bg-brand-blue/15 blur-3xl"
          />
          <div className="relative overflow-hidden rounded-[28px] bg-surface p-2 shadow-soft ring-1 ring-line/60">
            <Image
              src={BRAND_IMAGES.hero}
              alt="Documents, a spreadsheet and a slide deck floating together"
              className="aspect-[16/11] w-full rounded-[20px]"
            />

            <div className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-medium text-ink shadow-soft backdrop-blur-md">
              <AiMark className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              ReflectIQ · drafting your deck
            </div>

            <div className="absolute bottom-5 right-5 rounded-2xl bg-surface/90 px-4 py-2.5 shadow-soft backdrop-blur-md">
              <p className="text-[11px] text-ink-muted">
                Q4 plan · live
              </p>
              <p className="font-display text-sm font-medium text-ink">Margin 56%</p>
            </div>
          </div>
        </div>
      </div>

      <BrandPlate />
    </section>
  );
}