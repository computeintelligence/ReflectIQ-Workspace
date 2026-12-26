import { Link } from "@tanstack/react-router";
import AiMark from "@/components/reflectiq/AiMark";
import { ArrowRight, FileText, Presentation, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const CAN = [
  { icon: FileText, label: "A designed document" },
  { icon: Presentation, label: "A finished deck" },
  { icon: Table2, label: "A working spreadsheet" },
];

export default function ReflectIQBand({ signedIn, enter }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8 sm:pt-20">
      <div className="relative overflow-hidden hero-gradient rounded-[28px] px-6 py-9 sm:px-10 sm:py-11">
        <div className="relative grid gap-9 lg:grid-cols-[1fr_0.92fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3.5 py-1.5 text-[12px] text-ink-muted ring-1 ring-line/60">
              <AiMark className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              ReflectIQ assistant
            </span>

            <h2 className="mt-4 font-display text-2xl font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[2rem]">
              <span className="text-ink-muted">Ask once.</span> Leave with a file you can send.
            </h2>

            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted">
              Describe what you need and ReflectIQ writes it, designs it, and hands it over — download
              it or keep it in Storage. Inside a studio it works on the file that is already open.
            </p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {CAN.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3.5 py-1.5 text-[12px] text-ink ring-1 ring-line/60"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>

            <Button asChild className="btn-brand mt-7 h-11 rounded-full px-5 text-sm font-medium">
              <Link to={enter}>
                {signedIn ? "Try ReflectIQ" : "Start free"}
                <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="space-y-2.5 rounded-3xl bg-surface/90 p-4 shadow-soft ring-1 ring-line/60">
            <p className="rounded-2xl bg-canvas px-4 py-3 text-[13px] leading-relaxed text-ink">
              “Draft a Q4 board update deck — numbers, risks, and what we do next.”
            </p>
            <p className="px-4 py-2 text-[13px] leading-relaxed text-ink-muted">
              Done — 11 slides, your violet theme, with speaker notes on every slide.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-[11.5px] font-medium text-surface">
                Download deck
              </span>
              <span className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[11.5px] font-medium text-ink">
                Save to Storage
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}