import { Link } from "@tanstack/react-router";
import { ClipboardList, FolderOpen, Palette, PenTool } from "lucide-react";

const STUDIOS = [
  { name: "Forms", icon: ClipboardList, body: "Build a form, share the link, collect the answers." },
  { name: "Design Studio", icon: Palette, body: "Covers, posts and graphics from live templates." },
  { name: "Fill & Sign", icon: PenTool, body: "Open a PDF, fill its fields and sign it on the page." },
  { name: "Storage", icon: FolderOpen, body: "Every file you make, in one place and always yours." },
];

export default function StudioGrid({ enter }) {
  return (
    <section aria-label="More studios" className="mx-auto w-full max-w-6xl px-5 pt-4 sm:px-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STUDIOS.map(({ name, icon: Icon, body }) => (
          <Link key={name} to={enter} className="card-premium block p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-violet text-white shadow-[0_8px_20px_-10px_rgba(109,59,245,0.9)]">
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-[15px] font-semibold text-ink">{name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{body}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}