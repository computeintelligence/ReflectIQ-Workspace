import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { NAV_ITEMS } from "@/components/shell/nav";
import AppLogo from "@/components/apps/AppLogo";

// Every app in the workspace, each under its own logo. `countKey` picks the real
// number of things the author keeps in that app; names come from the menu.
const APPS = [
  {
    to: "/composer",
    app: "documents",
    blurb: "Briefs, notes and long-form writing",
    countKey: "documents",
    unit: "documents",
  },
  {
    to: "/sheets",
    app: "sheets",
    blurb: "Numbers, budgets and formulas",
    countKey: "sheets",
    unit: "sheets",
  },
  {
    to: "/slides",
    app: "slides",
    blurb: "Decks that present themselves",
    countKey: "slides",
    unit: "decks",
  },
  {
    to: "/forms",
    app: "forms",
    blurb: "Collect answers with a link",
    countKey: "forms",
    unit: "forms",
  },
  { to: "/meet", app: "meet", blurb: "Calls with screen sharing" },
  { to: "/email", app: "email", blurb: "Your inbox, without the tab hopping" },
  { to: "/calendar", app: "calendar", blurb: "Your month, planned in one place" },
  {
    to: "/design",
    app: "design",
    blurb: "Posts, posters and thumbnails",
    countKey: "design",
    unit: "designs",
  },
  {
    to: "/storage",
    app: "storage",
    blurb: "Every file you keep, in one place",
    countKey: "files",
    unit: "files",
  },
  { to: "/convert", app: "convert", blurb: "Change any format" },
  { to: "/sign", app: "sign", blurb: "Sign a PDF in a minute" },
];

export default function AppsGrid({ counts }) {
  return (
    <section aria-labelledby="apps-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h2 id="apps-heading" className="font-display text-[20px] font-medium tracking-[-0.02em] text-ink">
          <span className="text-ink-muted">Your</span> workspace
        </h2>
        <p className="text-[12.5px] text-ink-muted">Every ReflectIQ app, one click away</p>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 min-[960px]:grid-cols-4">
        {APPS.map((item) => {
          const label = NAV_ITEMS.find((nav) => nav.to === item.to)?.label;
          const count = item.countKey ? counts?.[item.countKey] : null;
          return (
            <li key={item.to} className="min-w-0">
              <Link to={item.to} className="card-premium group flex h-full flex-col p-3.5 sm:p-4">
                <span className="flex items-start justify-between gap-2">
                  <AppLogo app={item.app} size={36} />
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-ink-muted/60 transition-colors group-hover:text-ink"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-3 block text-[14px] font-medium leading-tight text-ink">{label}</span>
                <span className="mt-1 block text-[12px] leading-snug text-ink-muted">{item.blurb}</span>
                {count !== null && count !== undefined && (
                  <span className="mt-auto pt-2.5 text-[11.5px] text-ink-muted">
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
