import { ArrowUpRight } from "lucide-react";
import KindChain from "@/components/automations/KindChain";

export default function TemplateGrid({ templates, busy, onPick }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {templates.map((template) => (
        <li key={template.id} className="min-w-0">
          <button type="button" disabled={busy} onClick={() => onPick(template)} className="card-premium group flex h-full w-full flex-col p-5 text-left disabled:opacity-60">
            <span className="flex w-full items-center justify-between gap-2">
              <KindChain kinds={template.kinds} max={5} />
              <ArrowUpRight className="h-[18px] w-[18px] shrink-0 text-ink-muted transition-colors group-hover:text-ink" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <span className="mt-5 text-[14.5px] font-medium leading-snug text-ink">{template.name}</span>
            <span className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{template.description}</span>
            {template.category && <span className="mt-auto pt-4 text-[12px] text-ink-muted">{template.category}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
