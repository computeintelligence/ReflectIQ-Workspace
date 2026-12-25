import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, Copy, ExternalLink, Link2, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { FILES_BUCKET, supabase } from "@/api/supabaseClient";
import FormTemplateThumb from "@/components/forms/FormTemplateThumb";
import { isLayout } from "@/components/forms/form-schema";
import { formStatus } from "@/lib/forms/form-logic";
import { createDoc } from "@/lib/office";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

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

export default function FormsList({ forms, stats, setForms }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [filter, setFilter] = useState("all");
  const [removing, setRemoving] = useState(null);
  const [renaming, setRenaming] = useState("");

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

  const duplicate = async (form) => {
    try {
      const record = await createDoc("form", { title: `${form.title} (copy)`, description: form.description || "", snapshot: form.snapshot });
      setForms((now) => [record, ...now]);
      toast.success("Form duplicated");
    } catch (error) {
      toast.error(error?.message || "We couldn't duplicate that form.");
    }
  };
  const rename = async (form, title) => {
    setRenaming("");
    const next = title.trim();
    if (!next || next === form.title) return;
    setForms((now) => now.map((item) => (item.id === form.id ? { ...item, title: next } : item)));
    try {
      await backend.entities.DocFile.update(form.id, { title: next });
    } catch {
      setForms((now) => now.map((item) => (item.id === form.id ? { ...item, title: form.title } : item)));
      toast.error("We couldn't rename that form.");
    }
  };
  const remove = async (form) => {
    setRemoving(null);
    try {
      // The database removes the answers with the form; their files go here.
      const folder = `${form.user_id}/form-uploads/${form.id}`;
      const { data: sent } = await supabase.storage.from(FILES_BUCKET).list(folder, { limit: 1000 });
      await backend.entities.DocFile.delete(form.id);
      if (sent?.length) await supabase.storage.from(FILES_BUCKET).remove(sent.map((file) => `${folder}/${file.name}`));
      setForms((now) => now.filter((item) => item.id !== form.id));
      toast.success("Form deleted");
    } catch {
      toast.error("We couldn't delete that form.");
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="mr-auto font-display text-xl font-bold text-ink">Your forms</h2>
        <label className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search forms" aria-label="Search forms" className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-[13.5px] text-ink outline-none focus:border-brand-violet/50" />
        </label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Show" className="h-10 rounded-xl border border-line bg-surface px-2.5 text-[13px] text-ink">
          <option value="all">All forms</option>
          <option value="open">Open</option>
          <option value="other">Not taking answers</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort by" className="h-10 rounded-xl border border-line bg-surface px-2.5 text-[13px] text-ink">
          <option value="recent">Last edited</option>
          <option value="answers">Most answers</option>
          <option value="name">Name</option>
        </select>
      </div>

      {rows.length === 0 && <p className="rounded-2xl border border-dashed border-line py-12 text-center text-[13.5px] text-ink-muted">{forms.length ? "No form matches. Clear the search or the filter." : "No forms yet. Start with a template or a blank form."}</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((form) => {
          const questions = (form.snapshot?.components || []).filter((item) => !isLayout(item)).length;
          const [label, tone] = STATUS[form.status];
          return (
            <li key={form.id} className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition hover:border-brand-violet/40 hover:shadow-lift">
              <Link to="/forms/$fileId" params={{ fileId: form.id }} aria-label={`Edit ${form.title}`} className="block p-2 pb-0">
                <FormTemplateThumb template={{ schema: { settings: form.snapshot?.settings, components: form.snapshot?.components || [] } }} />
              </Link>
              <div className="p-4 pt-3">
                <div className="flex items-center gap-2">
                  {renaming === form.id ? (
                    <input autoFocus defaultValue={form.title} aria-label="Form name" onBlur={(event) => rename(form, event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} className="h-8 min-w-0 flex-1 rounded-lg border border-brand-violet/50 bg-surface px-2 text-[14px] font-bold text-ink outline-none" />
                  ) : (
                    <Link to="/forms/$fileId" params={{ fileId: form.id }} className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink hover:text-brand-violet">{form.title}</Link>
                  )}
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", tone)}>{label}</span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">{questions} {questions === 1 ? "question" : "questions"} · edited {day(form.updated_date)}</p>
                <div className="mt-3 flex items-center gap-1 border-t border-line pt-3">
                  <Link to="/forms/$fileId/responses" params={{ fileId: form.id }} className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-ink hover:bg-canvas">
                    <BarChart3 className="h-4 w-4 text-brand-violet" aria-hidden="true" />
                    <span className="tabular-nums">{stats ? form.stat.count : "–"}</span> {form.stat.count === 1 ? "answer" : "answers"}
                  </Link>
                  <button type="button" onClick={() => copyLink(form)} aria-label={`Copy link to ${form.title}`} title="Copy link" className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><Link2 className="h-4 w-4" aria-hidden="true" /></button>
                  <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`More for ${form.title}`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"><MoreHorizontal className="h-4 w-4" aria-hidden="true" /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44 rounded-xl">
                      <DropdownMenuItem onSelect={() => window.open(`/f/${form.id}`, "_blank", "noopener")}><ExternalLink className="mr-2 h-4 w-4" />Open form</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setTimeout(() => setRenaming(form.id), 50)}><Pencil className="mr-2 h-4 w-4" />Rename</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => duplicate(form)}><Copy className="mr-2 h-4 w-4" />Duplicate</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setRemoving(form)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{removing?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its link stops working{removing?.stat.count ? ` and its ${removing.stat.count} ${removing.stat.count === 1 ? "answer is" : "answers are"} deleted` : ""}. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove(removing)} className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete form</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
