import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  LayoutTemplate,
  Palette,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import SlideStage from "@/components/office/SlideStage";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import EditorMenuBar from "@/components/studio/EditorMenuBar";
import EditorTemplates from "@/components/studio/EditorTemplates";
import RevealPresenter from "@/components/slides/RevealPresenter";
import RevealStage from "@/components/slides/RevealStage";
import SlideToolbar from "@/components/slides/SlideToolbar";
import DeckExport from "@/components/office/DeckExport";
import ThemeEditor from "@/components/office/ThemeEditor";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { BLANK_SLIDE, deckOf } from "@/lib/office";
import { DECK_THEMES } from "@/lib/deck-theme";
import { LAYOUTS } from "@/lib/slide-options";
import { DECK_TEMPLATES } from "@/lib/studio-templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";


// The presentation surface: a slide rail, the slide itself, and the fields that
// fill it. Everything is saved into the file's snapshot as you type.
export default function DeckEditor({ file, onSave }) {
  const [deck, setDeck] = useState(() => deckOf(file.snapshot));
  const [index, setIndex] = useState(0);
  const [title, setTitle] = useState(file.title || "Untitled presentation");
  const [presenting, setPresenting] = useState(false);
  const [urls, setUrls] = useState({});
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);

  useCommandShortcut(setPalette);
  const saveRef = useRef(onSave);
  const timer = useRef(null);
  const titleTimer = useRef(null);

  saveRef.current = onSave;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (titleTimer.current) clearTimeout(titleTimer.current);
  }, []);

  const slide = deck.slides[index] || deck.slides[0];
  const theme = deck.theme;

  // Slide pictures are stored privately, so each one is signed when the deck
  // opens and again whenever a picture is added.
  useEffect(() => {
    const missing = [...new Set(deck.slides.map((item) => item.image_uri).filter((uri) => uri && !urls[uri]))];
    if (!missing.length) return undefined;
    let alive = true;
    Promise.all(
      missing.map((uri) =>
        backend.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
          .then(({ signed_url }) => [uri, signed_url])
          .catch(() => [uri, ""])
      )
    ).then((pairs) => {
      if (alive) setUrls((current) => ({ ...current, ...Object.fromEntries(pairs) }));
    });
    return () => {
      alive = false;
    };
  }, [deck.slides, urls]);

  const shown = (item) => ({
    ...item,
    image_url: item.image_uri ? urls[item.image_uri] || "" : item.image_url || "",
  });

  const commit = (next) => {
    setDeck(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => saveRef.current?.({ snapshot: next }), 700);
  };

  const patchSlide = (patch) => {
    commit({ ...deck, slides: deck.slides.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  };

  const addSlide = () => {
    const slides = [...deck.slides, { ...BLANK_SLIDE, title: "New slide" }];
    commit({ ...deck, slides });
    setIndex(slides.length - 1);
  };

  const duplicateSlide = () => {
    const slides = [...deck.slides];
    slides.splice(index + 1, 0, { ...slide });
    commit({ ...deck, slides });
    setIndex(index + 1);
  };

  const deleteSlide = () => {
    if (deck.slides.length === 1) {
      toast("A presentation needs at least one slide");
      return;
    }
    const slides = deck.slides.filter((_, i) => i !== index);
    commit({ ...deck, slides });
    setIndex(Math.max(0, index - 1));
  };

  const moveSlide = (direction) => {
    const target = index + direction;
    if (target < 0 || target >= deck.slides.length) return;
    const slides = [...deck.slides];
    [slides[index], slides[target]] = [slides[target], slides[index]];
    commit({ ...deck, slides });
    setIndex(target);
  };

  const addImage = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    try {
      const { file_uri } = await backend.integrations.Core.UploadPrivateFile({ file: chosen });
      patchSlide({ image_uri: file_uri, layout: "image" });
    } catch {
      toast.error("We couldn't upload that image.");
    }
  };

  const rename = (value) => {
    setTitle(value);
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => saveRef.current?.({ title: value || "Untitled presentation" }), 700);
  };

  // Presenter view runs its own keyboard shortcuts.

  const applyDeck = (template) => {
    const next = template
      ? template.build()
      : { transition: "fade", slides: [{ ...BLANK_SLIDE, title: "Untitled slide" }] };
    commit({ ...next, theme });
    setIndex(0);
    setTemplatesOpen(false);
    toast.success("Template applied");
  };

  // The theme is the deck's design system, so a colour change restyles every
  // slide that has not been given a colour of its own.
  const applyTheme = (patch) => {
    const next = { ...theme, ...patch };
    commit({
      ...deck,
      theme: next,
      slides: deck.slides.map((item) => ({
        ...item,
        background: patch.surface ? next.surface : item.background,
        color: patch.primary ? next.primary : item.color,
      })),
    });
    toast.success("Theme applied to every slide");
  };

  // ReflectIQ can read the deck and add slides — each block it returns becomes
  // one slide, a title then its bullets.
  const appendSlides = (text) => {
    const blocks = String(text)
      .split(/\n\s*---\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);
    if (!blocks.length) return;

    const added = blocks.map((block) => {
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const heading = (lines[0] || "New slide").replace(/^#+\s*/, "").replace(/^[-*]\s*/, "");
      const bullets = lines.slice(1).map((line) => line.replace(/^[-*]\s*/, ""));
      return {
        ...BLANK_SLIDE,
        title: heading,
        body: bullets.join("\n"),
        layout: bullets.length ? "bullets" : "title",
      };
    });

    commit({ ...deck, slides: [...deck.slides, ...added] });
    setIndex(deck.slides.length);
  };

  // The slide bot reads the words on every slide, so a typo or a clumsy line is
  // marked before the deck is shown to anyone.
  const proofText = deck.slides
    .map((item, i) => `Slide ${i + 1}: ${item.title || "(untitled)"}\n${String(item.body || "").split("\n").filter(Boolean).join("\n")}`)
    .join("\n\n");

  const proof = useProofread({ mode: "slides", title, content: proofText });

  // Which slide the issue sits on: the number the bot named when that slide really
  // holds the words, otherwise the first slide that does.
  const slideFor = (issue) => {
    const quote = String(issue.original || "").trim();
    const holds = (item) =>
      quote && (String(item.title || "").includes(quote) || String(item.body || "").includes(quote));
    const named = Number(issue.where) - 1;
    if (Number.isInteger(named) && deck.slides[named] && holds(deck.slides[named])) return named;
    return deck.slides.findIndex(holds);
  };

  const fixProof = (issue) => {
    const quote = String(issue.original || "").trim();
    if (!quote || !issue.suggestion) return;
    const at = slideFor(issue);
    if (at === -1) return;
    const swap = (text) => String(text || "").replace(quote, issue.suggestion);
    commit({
      ...deck,
      slides: deck.slides.map((item, i) =>
        i === at ? { ...item, title: swap(item.title), body: swap(item.body) } : item
      ),
    });
    proof.dismiss(issue.id);
    toast.success("Fixed");
  };

  const jumpProof = (issue) => {
    const at = slideFor(issue);
    if (at !== -1) setIndex(at);
  };

  useReflectIQStudio({
    studio: "slides",
    label: "this presentation",
    insertLabel: "Add slides",
    getContext: () => {
      const outline = deck.slides
        .slice(0, 14)
        .map((item, i) => `${i + 1}. ${item.title || "(untitled)"}\n${String(item.body || "").slice(0, 240)}`)
        .join("\n");
      return `Presentation "${title}", ${deck.slides.length} slides, current slide ${index + 1}.\n${outline}`;
    },
    onInsert: appendSlides,
  });

  const commands = [
    { label: "New from template", icon: LayoutTemplate, run: () => setTemplatesOpen(true) },
    { label: "Theme editor", icon: Palette, run: () => setThemeOpen(true) },
    { label: "Export slides", icon: Download, run: () => setExportOpen(true) },
    { label: "New slide", icon: Plus, run: addSlide },
    { label: "Duplicate slide", icon: Copy, run: duplicateSlide },
    { label: "Delete slide", icon: Trash2, run: deleteSlide },
    { label: "Present with notes", icon: Play, run: () => setPresenting(true) },
  ];

  const menus = [
    {
      label: "File",
      items: [
        { label: "New from template…", icon: LayoutTemplate, onSelect: () => setTemplatesOpen(true) },
        { label: "Export…", icon: Download, onSelect: () => setExportOpen(true) },
      ],
    },
    {
      label: "Insert",
      items: [
        { label: "New slide", icon: Plus, onSelect: addSlide },
        { label: "Duplicate slide", icon: Copy, onSelect: duplicateSlide },
      ],
    },
    {
      label: "Design",
      items: [
        { label: "Theme editor…", icon: Palette, onSelect: () => setThemeOpen(true) },
        { separator: true },
        ...DECK_THEMES.map((preset) => ({ label: preset.label, onSelect: () => applyTheme({ ...preset }) })),
      ],
    },
    {
      label: "Layout",
      items: LAYOUTS.map((layout) => ({ label: layout.label, onSelect: () => patchSlide({ layout: layout.id }) })),
    },
    {
      label: "Slide",
      items: [
        { label: "Move up", icon: ChevronUp, onSelect: () => moveSlide(-1) },
        { label: "Move down", icon: ChevronDown, onSelect: () => moveSlide(1) },
        { separator: true },
        { label: "Delete slide", icon: Trash2, onSelect: deleteSlide },
      ],
    },
    {
      label: "Slide show",
      items: [{ label: "Present", icon: Play, onSelect: () => setPresenting(true) }],
    },
  ];

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 bg-canvas pb-1 pt-1">
        <EditorMenuBar
          menus={menus}
          onSearch={() => setPalette(true)}
          actions={
            <ProofreadButton
              enabled={proof.enabled}
              onToggle={proof.toggle}
              count={proof.issues.length}
              checking={proof.checking}
              onOpen={() => setProofOpen(true)}
            />
          }
        />
      </div>

      <ProofPanel
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        mode="slides"
        issues={proof.issues}
        checking={proof.checking}
        error={proof.error}
        onFix={fixProof}
        onIgnore={(issue) => proof.dismiss(issue.id)}
        onJump={jumpProof}
      />

      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        commands={commands}
        templates={DECK_TEMPLATES}
        onPickTemplate={applyDeck}
        placeholder="Search slide commands, templates and files…"
      />

      <EditorTemplates
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        templates={DECK_TEMPLATES}
        onPick={applyDeck}
        title="Start from a template"
        description="Pick a deck and it replaces this presentation — your file is saved straight away."
        blankLabel="Blank deck"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={title}
          onChange={(event) => rename(event.target.value)}
          aria-label="Presentation name"
          className="h-11 max-w-md rounded-xl border-line bg-surface text-base font-semibold"
        />
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-[3.75rem] lg:max-h-[calc(100vh-6rem)] lg:w-40 lg:flex-col lg:self-start lg:overflow-x-hidden lg:overflow-y-auto lg:pr-1">
          {deck.slides.map((item, i) => (
            <button
              key={`${item.title}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg border-2 text-left transition-colors lg:w-full",
                i === index ? "border-brand-violet" : "border-line hover:border-brand-violet/40"
              )}
            >
              <div className="pointer-events-none h-full w-full">
                <SlideStage slide={shown(item)} scale={0.16} theme={theme} />
              </div>
              <span className="absolute bottom-0.5 left-1 rounded bg-black/55 px-1 text-[10px] font-semibold text-white">
                {i + 1}
              </span>
            </button>
          ))}
          <Button
            onClick={addSlide}
            variant="outline"
            className="aspect-video w-32 shrink-0 rounded-lg border-dashed border-line text-xs lg:w-full"
          >
            <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Slide
          </Button>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <SlideToolbar
            slide={slide}
            deck={deck}
            onAdd={addSlide}
            onDuplicate={duplicateSlide}
            onDelete={deleteSlide}
            onMove={moveSlide}
            onLayout={(layout) => patchSlide({ layout })}
            onBackground={(background) => patchSlide({ background })}
            onInk={(color) => patchSlide({ color })}
            onTransition={(transition) => commit({ ...deck, transition })}
            onTheme={(id) => {
              const preset = DECK_THEMES.find((item) => item.id === id);
              if (preset) applyTheme({ ...preset });
            }}
            onThemeEditor={() => setThemeOpen(true)}
            onImage={addImage}
            onPresent={() => setPresenting(true)}
            onExport={() => setExportOpen(true)}
          />

          <RevealStage
            slides={deck.slides.map(shown)}
            index={index}
            theme={theme}
            transition={deck.transition}
            onIndex={setIndex}
            className="aspect-video w-full"
          />

          <Input
            value={slide.title || ""}
            onChange={(event) => patchSlide({ title: event.target.value })}
            aria-label="Slide title"
            placeholder="Slide title"
            className="h-11 rounded-xl border-line text-base font-semibold"
          />
          <Textarea
            value={slide.body || ""}
            onChange={(event) => patchSlide({ body: event.target.value })}
            aria-label="Slide text"
            placeholder={slide.layout === "bullets" ? "One point per line" : "Slide text"}
            rows={4}
            className="rounded-xl border-line"
          />
          <Textarea
            value={slide.notes || ""}
            onChange={(event) => patchSlide({ notes: event.target.value })}
            aria-label="Speaker notes"
            placeholder="Speaker notes — only you see these while presenting"
            rows={3}
            className="rounded-xl border-line bg-canvas"
          />
        </div>
      </div>

      <ReflectIQButton variant="floating" />

      <ThemeEditor open={themeOpen} onOpenChange={setThemeOpen} theme={theme} onApply={applyTheme} />

      <DeckExport
        open={exportOpen}
        onOpenChange={setExportOpen}
        slides={deck.slides.map(shown)}
        theme={theme}
        index={index}
        title={title}
      />

      {presenting && (
        <RevealPresenter
          slides={deck.slides.map(shown)}
          index={index}
          onIndex={setIndex}
          transition={deck.transition}
          title={title}
          theme={theme}
          onClose={() => setPresenting(false)}
        />
      )}
    </div>
  );
}