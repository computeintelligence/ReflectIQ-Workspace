import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { NAV_ITEMS } from "@/components/shell/navItems";
import AppLogo from "@/components/apps/AppLogo";

// Every app in the workspace, each under its own logo. `countKey` picks the real
// number of things the author keeps in that app.
const APPS = [
  {
    to: "/composer",
    app: "documents",
    label: "Documents",
    blurb: "Briefs, notes and long-form writing",
    countKey: "documents",
    unit: "documents",
  },
  {
    to: "/sheets",
    app: "sheets",
    label: "Spreadsheets",
    blurb: "Numbers, budgets and formulas",
    countKey: "sheets",
    unit: "sheets",
  },
  {
    to: "/slides",
    app: "slides",
    label: "Presentations",
    blurb: "Decks that present themselves",
    countKey: "slides",
    unit: "decks",
  },
  {
    to: "/forms",
    app: "forms",
    label: "Forms",
    blurb: "Collect answers with a link",
    countKey: "forms",
    unit: "forms",
  },
  { to: "/meet", app: "meet", label: "Meet", blurb: "Calls with screen sharing" },
  { to: "/email", app: "email", label: "Email", blurb: "Your inbox, without the tab hopping" },
  { to: "/calendar", app: "calendar", label: "Calendar", blurb: "Your month, planned in one place" },
  {
    to: "/design",
    app: "design",
    label: "Design Studio",
    blurb: "Posts, posters and thumbnails",
    countKey: "design",
    unit: "designs",
  },
  {
    to: "/storage",
    app: "storage",
    label: "Storage",
    blurb: "Every file you keep, in one place",
    countKey: "files",
    unit: "files",
  },
  { to: "/convert", app: "convert", label: "Converter", blurb: "Change any format" },
  { to: "/sign", app: "sign", label: "Fill & Sign", blurb: "Sign a PDF in a minute" },
];

export default function AppsGrid({ counts }) {
  return (
    <section aria-labelledby="apps-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h2 id="apps-heading" className="font-display text-lg font-bold text-ink">
          Your workspace
        </h2>
        <p className="text-[12px] text-ink-muted">Every ReflectIQ app, one click away</p>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {APPS.map((item) => {
          const tone = NAV_ITEMS.find((nav) => nav.to === item.to)?.tone;
          const count = item.countKey ? counts?.[item.countKey] : null;
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                className="card-premium group flex h-full flex-col overflow-hidden p-4"
                style={{ backgroundImage: `linear-gradient(160deg, ${tone}14, transparent 55%)` }}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <AppLogo app={item.app} size={44} />
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-ink-muted/60 transition-colors group-hover:text-brand-violet"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-3 block text-[13.5px] font-semibold leading-tight text-ink">
                  {item.label}
                </span>
                <span className="mt-1 block text-[11.5px] leading-snug text-ink-muted">{item.blurb}</span>
                {count !== null && count !== undefined && (
                  <span className="mt-3 inline-flex w-fit items-center rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-ink-muted">
                    {count.toLocaleString("en-US")} {count === 1 ? item.unit.replace(/s$/, "") : item.unit}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
