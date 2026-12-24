import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BookOpen,
  ClipboardList,
  FileText,
  FolderOpen,
  Palette,
  PenTool,
  Presentation,
  Table2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const APPS = [
  { to: "/composer", label: "Documents", icon: FileText, group: "Write", blurb: "Long-form writing" },
  { to: "/books", label: "Books", icon: BookOpen, group: "Write", blurb: "Manuscript to ebook" },
  { to: "/sheets", label: "Spreadsheets", icon: Table2, group: "Data", blurb: "Numbers and formulas" },
  { to: "/forms", label: "Forms", icon: ClipboardList, group: "Data", blurb: "Collect answers" },
  { to: "/slides", label: "Presentations", icon: Presentation, group: "Design", blurb: "Decks that present" },
  { to: "/design", label: "Design Studio", icon: Palette, group: "Design", blurb: "Covers, posters, flyers" },
  { to: "/storage", label: "Storage", icon: FolderOpen, group: "Files", blurb: "Everything you keep" },
  { to: "/convert", label: "Converter", icon: ArrowLeftRight, group: "Files", blurb: "Change any format" },
  { to: "/sign", label: "Fill & Sign", icon: PenTool, group: "Files", blurb: "Sign a PDF" },
];

const GROUPS = ["All", "Write", "Data", "Design", "Files"];

// The workspace launcher: every app as a compact card under the tabs that group
// them — the way a workspace opens with its tools, not one file type.
export default function AppLauncher() {
  const [group, setGroup] = useState("All");
  const shown = group === "All" ? APPS : APPS.filter((app) => app.group === group);

  return (
    <section
      aria-labelledby="apps-heading"
      className="rounded-2xl border border-line bg-surface p-5 shadow-soft"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="apps-heading" className="text-[15px] font-bold text-ink">
          Workspace apps
        </h2>
        <p className="text-[12px] text-ink-muted">Every tool in ReflectIQ, one click away</p>
      </div>

      <div className="no-scrollbar mt-3 flex items-center gap-5 overflow-x-auto border-b border-line">
        {GROUPS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGroup(item)}
            aria-pressed={group === item}
            className={cn(
              "relative shrink-0 pb-2.5 pt-1 text-[12px] transition-colors",
              group === item ? "font-semibold text-ink" : "font-medium text-ink-muted hover:text-ink"
            )}
          >
            {item}
            {group === item && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ to, label, icon: Icon, group: name, blurb }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full items-start gap-3 rounded-xl border border-line bg-surface p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/30 hover:shadow-soft"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-brand-violet">
                  {label}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-ink-muted">{blurb}</span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted/80">
                  {name}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
