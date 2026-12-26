import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Presentation, Table2 } from "lucide-react";
import { Image } from "@/components/ui/image";
import { BRAND_IMAGES } from "@/lib/brand";

const SHOWCASE = [
  {
    name: "Documents",
    icon: FileText,
    image: BRAND_IMAGES.documents,
    body: "Pages, styles, tables and shapes — formatted as you type, paginated when you print.",
  },
  {
    name: "Spreadsheets",
    icon: Table2,
    image: BRAND_IMAGES.sheets,
    body: "Formulas, named ranges and live totals in a real grid you can hand to anyone.",
  },
  {
    name: "Presentations",
    icon: Presentation,
    image: BRAND_IMAGES.slides,
    body: "Slide decks with themes, layouts, speaker notes and a presenter view.",
  },
];

export default function ShowcaseSection({ enter }) {
  return (
    <section aria-labelledby="showcase-heading" className="mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8 sm:pt-20">
      <div className="max-w-2xl">
        <p className="text-[13px] text-ink-muted">The studios</p>
        <h2
          id="showcase-heading"
          className="mt-2 font-display text-2xl font-medium tracking-tight text-ink sm:text-[2rem]"
        >
          <span className="text-ink-muted">Made for the work</span> you actually do
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
          Each studio is built for its own craft — then everything lands in the same Storage, ready to
          open again.
        </p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SHOWCASE.map(({ name, icon: Icon, image, body }) => (
          <Link key={name} to={enter} className="card-premium group block overflow-hidden">
            <div className="relative aspect-[4/3] overflow-hidden bg-canvas">
              <Image
                src={image}
                alt=""
                className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-medium text-ink shadow-soft backdrop-blur-md">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                {name}
              </span>
            </div>

            <div className="p-4">
              <p className="font-display text-base font-medium text-ink">{name}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{body}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-primary">
                Open {name}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}