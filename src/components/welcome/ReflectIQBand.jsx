import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Presentation, Sparkles, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const CAN = [
  { icon: FileText, label: "A designed document" },
  { icon: Presentation, label: "A finished deck" },
  { icon: Table2, label: "A working spreadsheet" },
];

export default function ReflectIQBand({ signedIn, enter }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8 sm:pt-20">
      <div className="relative overflow-hidden rounded-2xl bg-ink px-6 py-9 sm:px-10 sm:py-11">
        <div aria-hidden="true" className="brand-mesh pointer-events-none absolute inset-0 opacity-80" />

        <div className="relative grid gap-9 lg:grid-cols-[1fr_0.92fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ReflectIQ assistant
            </span>

            <h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[2rem]">
              Ask once. Leave with a file you can send.
            </h2>

            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
              Describe what you need and ReflectIQ writes it, designs it, and hands it over — download
              it or keep it in Storage. Inside a studio it works on the file that is already open.
            </p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {CAN.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white/85"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>

            <Button asChild className="btn-brand mt-7 h-11 rounded-xl px-5 text-sm font-semibold">
              <Link to={enter}>
                {signedIn ? "Try ReflectIQ" : "Start free"}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
            <p className="rounded-xl bg-white/90 px-3 py-2.5 text-[13px] leading-relaxed text-ink">
              “Draft a Q4 board update deck — numbers, risks, and what we do next.”
            </p>
            <p className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-[13px] leading-relaxed text-white/85">
              Done — 11 slides, your violet theme, with speaker notes on every slide.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink">
                Download deck
              </span>
              <span className="rounded-lg border border-white/25 px-2.5 py-1.5 text-[11px] font-semibold text-white/85">
                Save to Storage
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}