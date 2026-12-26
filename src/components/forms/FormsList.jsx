import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, Eye, Link2 } from "lucide-react";
import { toast } from "sonner";
import FileMenu from "@/components/files/FileMenu";
import SearchField from "@/components/files/SearchField";
import Section from "@/components/files/Section";
import FormTemplateThumb from "@/components/forms/FormTemplateThumb";
import { isLayout } from "@/components/forms/form-schema";
import { formStatus } from "@/lib/forms/form-logic";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const FEW = 6;
const STATUS = {
  open: ["Open", "bg-emerald-100 text-emerald-800"],
  closed: ["Closed", "bg-slate-200 text-slate-700"],
  ended: ["Ended", "bg-slate-200 text-slate-700"],
  full: ["Full", "bg-amber-100 text-amber-900"],
  scheduled: ["Opens later", "bg-sky-100 text-sky-900"],
};
const SORTS = {
  recent: (a, b) => new Date(b.updated_date) - new Date(a.updated_date),
  answers: (a, b) => b.stat.count - a.stat.count,
  name: (a, b) => a.title.localeCompare(b.title),
};
const day = (value) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function FormsList({ forms, stats, menu }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [filter, setFilter] = useState("all");
  const [all, setAll] = useState(false);

  const rows = forms
    .map((form) => {
      const stat = stats?.[form.id] || { count: 0, last: null };
      return { ...form, title: form.title || "Untitled form", stat, status: formStatus(form.snapshot?.settings, stat.count) };
    })
    .filter((form) => form.title.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((form) => filter === "all" || (filter === "open") === (form.status === "open"))
    .sort(SORTS[sort]);

  const copyLink = (form) =>
    navigator.clipboard?.writeText(`${window.location.origin}/f/${form.id}`).then(() => toast.success("Link copied"), () => toast.error("Your browser blocked copying."));

  return (
    <Section title="Recent forms" total={rows.length} few={FEW} all={all} onAll={setAll} noun="forms" tools={<SearchField value={query} onChange={setQuery} label="Search forms" />}>
      <div className="flex flex-wrap items-center gap-2">
        <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Show" className="h-9 rounded-full bg-surface px-3 ring-1 ring-line/70 text-[13px] text-ink">
          <option value="all">All forms</option>
          <option value="open">Open</option>
          <option value="other">Not taking answers</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort by" className="h-9 rounded-full bg-surface px-3 ring-1 ring-line/70 text-[13px] text-ink">
          <option value="recent">Last edited</option>
          <option value="answers">Most answers</option>
          <option value="name">Name</option>
        </select>
      </div>

      {rows.length === 0 && <p className="rounded-2xl border border-dashed border-line py-12 text-center text-[13.5px] text-ink-muted">{forms.length ? "No form matches. Clear the search or the filter." : "No forms yet. Start with a template or a blank form."}</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(all || query ? rows : rows.slice(0, FEW)).map((form) => {
          const questions = (form.snapshot?.components || []).filter((item) => !isLayout(item)).length;
          const [label, tone] = STATUS[form.status];
          return (
            <li key={form.id} className="card-premium">
              <Link to="/forms/$fileId" params={{ fileId: form.id }} aria-label={`Edit ${form.title}`} className="block p-2 pb-0">
                <FormTemplateThumb template={{ schema: { settings: form.snapshot?.settings, components: form.snapshot?.components || [] } }} />
              </Link>
              <div className="p-4 pt-3">
                <div className="flex items-center gap-2">
                  <Link to="/forms/$fileId" params={{ fileId: form.id }} className="min-w-0 flex-1 truncate text-[14.5px] font-medium text-ink hover:text-brand-violet">{form.title}</Link>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium", tone)}>{label}</span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">{questions} {questions === 1 ? "question" : "questions"} · edited {day(form.updated_date)}</p>
                <div className="mt-3 flex items-center gap-1 border-t border-line pt-3">
                  <Link to="/forms/$fileId/responses" params={{ fileId: form.id }} className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-ink hover:bg-canvas">
                    <BarChart3 className="h-4 w-4 text-brand-violet" aria-hidden="true" />
                    <span className="tabular-nums">{stats ? form.stat.count : "–"}</span> {form.stat.count === 1 ? "answer" : "answers"}
                  </Link>
                  <button type="button" onClick={() => copyLink(form)} aria-label={`Copy link to ${form.title}`} title="Copy link" className="grid h-9 w-9 place-items-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"><Link2 className="h-4 w-4" aria-hidden="true" /></button>
                  <FileMenu file={form} {...menu}>
                    <DropdownMenuItem onSelect={() => window.open(`/f/${form.id}`, "_blank", "noopener")} className="rounded-xl"><Eye className="mr-2.5 h-4 w-4" strokeWidth={1.7} aria-hidden="true" />See it as a visitor</DropdownMenuItem>
                  </FileMenu>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

    </Section>
  );
}
