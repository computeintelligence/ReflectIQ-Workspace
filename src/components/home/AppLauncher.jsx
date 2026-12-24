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

// The workspace launcher: every app as its own card under the tabs that group
// them — the way a workspace opens with its tools, not one file type.
export default function AppLauncher() {
  const [group, setGroup] = useState("All");
  const shown = group === "All" ? APPS : APPS.filter((app) => app.group === group);

  return (
    <section aria-labelledby="apps-heading" className="space-y-5">
      <h2 id="apps-heading" className="sr-only">
        Workspace apps
      </h2>

      <div className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-line">
        {GROUPS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGroup(item)}
            aria-pressed={group === item}
            className={cn(
              "relative shrink-0 pb-3 pt-1 text-[13px] transition-colors",
              group === item ? "font-semibold text-ink" : "font-medium text-ink-muted hover:text-ink"
            )}
          >
            {item}
            {group === item && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ to, label, icon: Icon, group: name, blurb }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full flex-col rounded-[20px] border border-line bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-violet/30 hover:shadow-lift"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-violet/10 text-brand-violet">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <p className="mt-5 text-[12px] font-medium text-ink-muted">Workspace app</p>
              <h3 className="mt-1 text-[17px] font-bold leading-snug text-ink">{label}</h3>

              <div className="mt-auto flex items-end justify-between gap-3 pt-6">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">{blurb}</p>
                </div>
                <span className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-[12px] font-semibold text-primary-foreground transition-opacity group-hover:opacity-90">
                  Open
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}