import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import BrandPlate from "@/components/welcome/BrandPlate";
import { BRAND_IMAGES, BRAND_TAGLINE } from "@/lib/brand";

export default function HeroSection({ signedIn, enter }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14 lg:pt-16">
      <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs font-medium text-ink-muted backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />
            {BRAND_TAGLINE}
          </span>

          <h1 className="mt-5 font-display text-[2.3rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[3.1rem]">
            One workspace for <span className="brand-gradient-text">everything you make</span>
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-[17px]">
            Documents, spreadsheets, presentations, forms, design and PDFs — kept together, saved
            automatically, and open to ReflectIQ whenever you want a second pair of hands.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              className="btn-brand h-12 w-full rounded-xl px-6 text-[15px] font-semibold sm:w-auto"
            >
              <Link to={enter}>
                {signedIn ? "Open your workspace" : "Create your workspace"}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {!signedIn && (
              <Button
                asChild
                variant="outline"
                className="h-12 w-full rounded-xl border-line bg-surface px-6 text-[15px] font-semibold text-ink hover:bg-muted sm:w-auto"
              >
                <Link to="/login">I already have an account</Link>
              </Button>
            )}
          </div>

          <p className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Email or Google sign-in. Your files stay private to you.
          </p>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-blue/30 via-transparent to-brand-violet/30 blur-2xl"
          />
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink shadow-[0_40px_90px_-45px_rgba(11,27,63,0.85)]">
            <Image
              src={BRAND_IMAGES.hero}
              alt="Documents, a spreadsheet and a slide deck floating together"
              className="aspect-[16/11] w-full"
            />

            <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ReflectIQ · drafting your deck
            </div>

            <div className="absolute bottom-3 right-3 rounded-xl border border-white/20 bg-white/15 px-3 py-2 backdrop-blur-md">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                Q4 plan · live
              </p>
              <p className="font-display text-sm font-semibold text-white">Margin 56%</p>
            </div>
          </div>
        </div>
      </div>

      <BrandPlate />
    </section>
  );
}