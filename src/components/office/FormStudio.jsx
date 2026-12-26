import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import {
  ArrowLeft, Check, CloudOff, Eye, Inbox, LayoutTemplate, Loader2, Palette, PencilRuler, Plus, Redo2, Search, Settings2, Share2,
  SlidersHorizontal, Trash2, Undo2,
} from "lucide-react";
import { toast } from "sonner";
import FormRenderer from "@/components/forms/FormRenderer";
import DesignPanel from "@/components/forms/builder/DesignPanel";
import Inspector from "@/components/forms/builder/Inspector";
import PreviewDialog from "@/components/forms/builder/PreviewDialog";
import QuestionCard from "@/components/forms/builder/QuestionCard";
import SettingsPanel from "@/components/forms/builder/SettingsPanel";
import SharePanel from "@/components/forms/builder/SharePanel";
import TemplatesDialog from "@/components/forms/builder/TemplatesDialog";
import Toolkit from "@/components/forms/builder/Toolkit";
import useFormEditor from "@/components/forms/builder/useFormEditor";
import { lookStyle } from "@/components/forms/FormBlocks";
import {
  CHOICE_TYPES, QUESTION_TYPES, blankQuestion, duplicateQuestion, insertQuestion, isLayout, lookOf, moveQuestion, optionValues,
  removeQuestion, updateQuestion,
} from "@/components/forms/form-schema";
import { formStatus } from "@/lib/forms/form-logic";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "build", label: "Build", icon: PencilRuler },
  { id: "design", label: "Design", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings2 },
  { id: "share", label: "Share", icon: Share2 },
];

function SaveState({ status, onRetry }) {
  if (status === "failed") {
    return <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 text-[12px] font-semibold text-destructive"><CloudOff className="h-3.5 w-3.5" aria-hidden="true" />Not saved. Retry</button>;
  }
  return (
    <span role="status" className="inline-flex items-center gap-1 text-[12px] text-ink-muted">
      {status === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />}
      {status === "saving" ? "Saving" : "Saved"}
    </span>
  );
}

// ReflectIQ writes fields one per line: "Label | type | option, option".
function readFields(text, components) {
  const known = QUESTION_TYPES.map((type) => type.id);
  const added = [];
  for (const line of String(text).split("\n").map((item) => item.trim()).filter(Boolean)) {
    const [label, rawType, rawOptions] = line.split("|").map((part) => part.trim());
    const type = known.find((id) => id.toLowerCase() === String(rawType || "").toLowerCase()) || "textfield";
    const question = blankQuestion(type, [...components, ...added]);
    if (label) question.label = label;
    if (CHOICE_TYPES.includes(type) && rawOptions) {
      question.data = { values: rawOptions.split(",").map((item) => item.trim()).filter(Boolean).map((item, i) => ({ label: item, value: `option${i + 1}` })) };
    }
    added.push(question);
  }
  return added;
}

// The form studio: every block on the left, the form itself in the middle and
// the selected block's rules on the right. Design, settings and sharing are tabs
// of the same window, and everything saves by itself.
export default function FormStudio({ file, save, shareUrl, responseCount }) {
  const editor = useFormEditor(file, save);
  const { schema, title, description, apply, undo, redo } = editor;
  const { components } = schema;
  const settings = schema.settings || {};
  const look = lookOf(schema);
  const [tab, setTab] = useState("build");
  const [activeKey, setActiveKey] = useState("");
  const [templates, setTemplates] = useState(components.length === 0);
  const [palette, setPalette] = useState(false);
  const [preview, setPreview] = useState(false);
  const [sheet, setSheet] = useState("");
  const [proofOpen, setProofOpen] = useState(false);
  useCommandShortcut(setPalette);

  const active = components.find((component) => component.key === activeKey);
  const status = formStatus(settings, responseCount || 0);

  useEffect(() => {
    const onKey = (event) => {
      if (!(event.metaKey || event.ctrlKey) || !["z", "y"].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      if (event.key.toLowerCase() === "y" || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const add = (type, index) => {
    const question = blankQuestion(type, components);
    const after = components.findIndex((component) => component.key === activeKey);
    apply((now) => insertQuestion(now, question, index ?? (after < 0 ? undefined : after + 1)));
    setActiveKey(question.key);
    setSheet("");
    setTab("build");
    setTimeout(() => {
      const card = document.querySelector(`[data-question="${question.key}"]`);
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
      card?.querySelector("textarea")?.select();
    }, 60);
  };

  const applyTemplate = (next) => {
    apply(() => ({ settings: schema.settings, ...structuredClone(next) }));
    setTemplates(false);
    setActiveKey("");
    toast.success(next.components.length ? "Template added" : "Form cleared");
  };

  const dropped = ({ source, destination, draggableId }) => {
    if (!destination || destination.droppableId !== "canvas") return;
    if (source.droppableId === "toolkit") add(draggableId.replace("tool:", ""), destination.index);
    else if (source.index !== destination.index) apply((now) => moveQuestion(now, source.index, destination.index));
  };

  const change = (key) => (patch, tag) => apply((now) => updateQuestion(now, key, patch), tag ? `${key}-${tag}` : "");

  // The form bot reads the questions and their choices, so a typo or a confusing
  // question is caught before the form is shared.
  const proofText = useMemo(
    () => components.filter((item) => item.label).map((item) => {
      const choices = optionValues(item).map((option) => option.label).join(", ");
      return `${item.label}${choices ? ` — options: ${choices}` : ""}`;
    }).join("\n"),
    [components]
  );
  const proof = useProofread({ mode: "form", title, content: proofText });

  const fixProof = (issue) => {
    const quote = String(issue.original || "").trim();
    if (!quote || !issue.suggestion) return;
    const holds = (item) => String(item.label || "").includes(quote) || optionValues(item).some((option) => String(option.label || "").includes(quote));
    const target = components.find((item) => item.key === issue.where && holds(item)) || components.find(holds);
    if (!target) return;
    const swap = (text) => String(text || "").replace(quote, issue.suggestion);
    apply((now) => updateQuestion(now, target.key, {
      label: swap(target.label),
      ...(target.data?.values ? { data: { ...target.data, values: target.data.values.map((option) => ({ ...option, label: swap(option.label) })) } } : {}),
    }));
    proof.dismiss(issue.id);
    toast.success("Fixed");
  };

  useReflectIQStudio({
    studio: "form",
    label: "this form",
    insertLabel: "Add fields to form",
    getContext: () => `Form "${title}" with ${components.length} blocks: ${components.map((item) => `${item.label || item.key} (${item.type})`).join(", ")}`,
    onInsert: (text) => {
      const added = readFields(text, components);
      if (!added.length) return;
      apply((now) => ({ ...now, components: [...now.components, ...added] }));
      toast.success("ReflectIQ added the fields");
    },
  });

  const commands = [
    ...QUESTION_TYPES.map((type) => ({ label: `Add ${type.label.toLowerCase()}`, icon: type.icon, run: () => add(type.id) })),
    { label: "Browse form templates", icon: LayoutTemplate, run: () => setTemplates(true) },
    { label: "Preview the form", icon: Eye, run: () => setPreview(true) },
    { label: "Clear all blocks", icon: Trash2, run: () => applyTemplate({ display: "form", components: [] }) },
  ];

  const tool = "grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-35";
  let number = 0;

  return (
    <div className="flex h-[100svh] flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="flex h-14 items-center gap-2 px-3">
          <Link to="/forms" aria-label="Back to forms" className={tool}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Link>
          <input
            value={title}
            onChange={(event) => editor.setMeta({ title: event.target.value })}
            onBlur={() => !title.trim() && editor.setMeta({ title: "Untitled form" })}
            aria-label="Form name"
            className="h-9 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[15px] font-bold text-ink outline-none transition hover:bg-canvas focus:bg-canvas sm:max-w-[320px]"
          />
          <SaveState status={editor.status} onRetry={editor.flush} />
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={undo} disabled={!editor.canUndo} aria-label="Undo" title="Undo" className={tool}><Undo2 className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" onClick={redo} disabled={!editor.canRedo} aria-label="Redo" title="Redo" className={tool}><Redo2 className="h-4 w-4" aria-hidden="true" /></button>
            <ReflectIQButton className="hidden sm:inline-flex" />
            <Button variant="outline" onClick={() => setPreview(true)} className="hidden h-9 rounded-xl border-line px-3 text-[13px] sm:inline-flex"><Eye className="mr-1.5 h-4 w-4" aria-hidden="true" />Preview</Button>
            <Button asChild className="btn-brand h-9 rounded-full px-3 text-[13px]">
              <Link to="/forms/$fileId/responses" params={{ fileId: file.id }}><Inbox className="h-4 w-4 sm:mr-1.5" aria-hidden="true" /><span className="hidden sm:inline">Responses</span>{responseCount !== null && <span className="ml-1.5 rounded-md bg-white/25 px-1.5 text-[12px] tabular-nums">{responseCount}</span>}</Link>
            </Button>
          </div>
        </div>

        <div className="flex h-11 items-center gap-1 overflow-x-auto px-3 [scrollbar-width:none]">
          <div role="tablist" aria-label="Form studio" className="flex h-full">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("inline-flex items-center gap-1.5 border-b-2 px-3 text-[13px] font-semibold transition-colors", tab === id ? "border-brand-violet text-brand-violet" : "border-transparent text-ink-muted hover:text-ink")}>
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => setTab("settings")} className="mr-1 hidden items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-semibold text-ink-muted hover:bg-canvas sm:inline-flex">
              <span className={cn("h-2 w-2 rounded-full", status === "open" ? "bg-emerald-500" : "bg-amber-500")} aria-hidden="true" />
              {{ open: "Taking answers", closed: "Closed", scheduled: "Opens later", ended: "Ended", full: "Full" }[status]}
            </button>
            <button type="button" onClick={() => setTemplates(true)} title="Templates" aria-label="Templates" className={tool}><LayoutTemplate className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" onClick={() => setPalette(true)} title="Search commands (Ctrl K)" aria-label="Search commands" className={tool}><Search className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" onClick={() => setPreview(true)} aria-label="Preview" className={cn(tool, "sm:hidden")}><Eye className="h-4 w-4" aria-hidden="true" /></button>
            <ProofreadButton enabled={proof.enabled} onToggle={proof.toggle} count={proof.issues.length} checking={proof.checking} onOpen={() => setProofOpen(true)} />
          </div>
        </div>
      </header>

      {tab === "build" && (
        <DragDropContext onDragEnd={dropped}>
          <div className="flex min-h-0 flex-1">
            <aside aria-label="Blocks" className="hidden w-[216px] shrink-0 border-r border-line bg-surface md:block"><Toolkit onAdd={(type) => add(type)} /></aside>

            <main className="min-w-0 flex-1 overflow-y-auto" style={{ background: look.backdrop }}>
              <div className="mx-auto w-full max-w-2xl space-y-3 px-3 py-5 sm:px-5" style={lookStyle(look)}>
                <div className="overflow-hidden border border-line bg-surface shadow-soft" style={{ borderRadius: "var(--form-radius)" }}>
                  {look.cover ? <img src={look.cover} alt="" className="h-36 w-full object-cover" /> : <div className="h-2" style={{ backgroundColor: look.accent.value }} aria-hidden="true" />}
                  <div className="px-5 py-5 sm:px-6">
                    {look.logo && <img src={look.logo} alt="" className="mb-3 h-12 object-contain" />}
                    <textarea value={title} rows={1} onChange={(event) => editor.setMeta({ title: event.target.value.replace(/\n/g, "") })} onFocus={() => setActiveKey("")} placeholder="Form title" aria-label="Form title" className="w-full resize-none bg-transparent text-[24px] font-bold leading-tight tracking-tight text-ink outline-none [field-sizing:content] placeholder:text-ink-muted/50" />
                    <textarea value={description} rows={1} onChange={(event) => editor.setMeta({ description: event.target.value })} onFocus={() => setActiveKey("")} placeholder="Say what this form is for (optional)" aria-label="Form description" className="mt-1.5 w-full resize-none bg-transparent text-[14px] leading-relaxed text-ink-muted outline-none [field-sizing:content] placeholder:text-ink-muted/60" />
                  </div>
                </div>

                <Droppable droppableId="canvas">
                  {(drop, over) => (
                    <div ref={drop.innerRef} {...drop.droppableProps} className={cn("min-h-24 rounded-2xl transition-colors", over.isDraggingOver && "bg-brand-violet/5")}>
                      {components.map((component, index) => {
                        if (!isLayout(component) && component.type !== "hidden") number += 1;
                        return (
                          <Draggable key={component.key} draggableId={component.key} index={index}>
                            {(drag, snapshot) => (
                              <div ref={drag.innerRef} {...drag.draggableProps} className="pb-3">
                                <QuestionCard
                                  component={component}
                                  number={settings.numbers && !isLayout(component) && component.type !== "hidden" ? number : 0}
                                  index={index}
                                  total={components.length}
                                  active={activeKey === component.key}
                                  dragging={snapshot.isDragging}
                                  handle={drag.dragHandleProps}
                                  onSelect={() => setActiveKey(component.key)}
                                  onChange={change(component.key)}
                                  onRemove={() => {
                                    apply((now) => removeQuestion(now, component.key));
                                    setActiveKey("");
                                    toast("Block deleted", { action: { label: "Undo", onClick: undo } });
                                  }}
                                  onDuplicate={() => apply((now) => duplicateQuestion(now, component.key))}
                                  onMove={(by) => apply((now) => moveQuestion(now, index, index + by))}
                                />
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {drop.placeholder}
                      {!components.length && !over.isDraggingOver && (
                        <div className="rounded-2xl border border-dashed border-ink-muted/30 bg-surface/70 px-4 py-12 text-center">
                          <p className="text-[14px] font-semibold text-ink">Add your first question</p>
                          <p className="mt-1 text-[13px] text-ink-muted">Drag a block here, click one, or start from a template.</p>
                          <Button variant="outline" onClick={() => setTemplates(true)} className="mt-4 h-10 rounded-xl border-line"><LayoutTemplate className="mr-1.5 h-4 w-4" aria-hidden="true" />Browse templates</Button>
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>

                <button type="button" onClick={() => add("textfield")} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-muted/30 bg-surface/80 text-[13px] font-semibold text-ink-muted transition-colors hover:border-brand-violet hover:text-brand-violet">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add a question
                </button>
                <div className="h-16 min-[900px]:h-6" />
              </div>
            </main>

            <aside aria-label="Block settings" className="hidden w-[284px] shrink-0 border-l border-line bg-surface min-[900px]:block">
              <Inspector component={active} components={components} quiz={settings.quiz?.on} onChange={active ? change(active.key) : undefined} />
            </aside>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-line bg-surface p-2.5 min-[900px]:hidden">
            <Button onClick={() => setSheet("blocks")} className="btn-brand h-11 flex-1 rounded-full md:hidden"><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />Add a block</Button>
            <Button onClick={() => setSheet("inspector")} disabled={!active} variant="outline" className="h-11 flex-1 rounded-xl border-line"><SlidersHorizontal className="mr-1.5 h-4 w-4" aria-hidden="true" />Block settings</Button>
          </div>
        </DragDropContext>
      )}

      {tab === "design" && (
        <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-6" style={{ background: look.backdrop }}>
            <div className="mx-auto max-w-2xl"><FormRenderer key={settings.layout} preview schema={schema} title={title} description={description} onSubmit={async () => ({})} /></div>
          </main>
          <aside className="max-h-[45svh] w-full shrink-0 overflow-y-auto border-b border-line bg-surface md:max-h-none md:w-[320px] md:border-b-0 md:border-l"><DesignPanel schema={schema} setSettings={editor.setSettings} /></aside>
        </div>
      )}
      {tab === "settings" && <main className="min-h-0 flex-1 overflow-y-auto"><SettingsPanel settings={settings} setSettings={editor.setSettings} /></main>}
      {tab === "share" && <main className="min-h-0 flex-1 overflow-y-auto"><SharePanel url={shareUrl} title={title} closed={status !== "open"} /></main>}

      <Sheet open={Boolean(sheet)} onOpenChange={(open) => !open && setSheet("")}>
        <SheetContent side="bottom" className="h-[75svh] rounded-t-2xl border-line bg-surface p-0 pt-10">
          <SheetTitle className="sr-only">{sheet === "blocks" ? "Add a block" : "Block settings"}</SheetTitle>
          {sheet === "blocks" && <Toolkit draggable={false} onAdd={(type) => add(type)} />}
          {sheet === "inspector" && <Inspector component={active} components={components} quiz={settings.quiz?.on} onChange={active ? change(active.key) : undefined} />}
        </SheetContent>
      </Sheet>

      <ProofPanel open={proofOpen} onClose={() => setProofOpen(false)} mode="form" issues={proof.issues} checking={proof.checking} error={proof.error} onFix={fixProof} onIgnore={(issue) => proof.dismiss(issue.id)} />
      <TemplatesDialog open={templates} onOpenChange={setTemplates} onPick={applyTemplate} />
      <PreviewDialog open={preview} onOpenChange={setPreview} schema={schema} title={title} description={description} />
      <CommandPalette open={palette} onOpenChange={setPalette} commands={commands} placeholder="Search form commands and files…" />
    </div>
  );
}
