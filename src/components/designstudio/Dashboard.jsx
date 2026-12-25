import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, Film, ImageIcon, Loader2, MoreHorizontal, Music2, Pause, Play, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import CanvasThumb from "@/components/designstudio/CanvasThumb";
import StudioRail, { RAIL_ITEMS } from "@/components/designstudio/StudioRail";
import { PillButton, inputClass } from "@/components/designstudio/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useBrand } from "@/lib/studio/brand";
import { AUDIO, FONTS, PHOTOS, VIDEOS } from "@/lib/studio/library";
import { IMAGE_SIZES, isImageProject, newProject } from "@/lib/studio/project";
import { createDesign, listDesigns, removeDesign } from "@/lib/studio/storage";
import { loadStudioFonts } from "@/lib/studio/fonts";
import { CREATE_PRESETS, IMAGE_PRESETS, TEMPLATES, TEMPLATE_CATEGORIES } from "@/lib/studio/templates";
import { cn } from "@/lib/utils";

const TITLES = {
  home: "Home",
  projects: "Projects",
  templates: "Templates",
  brand: "Brand Kit",
  assets: "Assets",
  audio: "Audio",
};

function when(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function SectionHead({ title, action, onAction }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-[15px] font-semibold text-[#141418]">{title}</h2>
      {action && (
        <button type="button" onClick={onAction} className="text-[12.5px] font-medium text-[#6f6f78] hover:text-[#141418]">
          {action}
        </button>
      )}
    </div>
  );
}

// A project's still, centred in its card at its own proportions.
function Framed({ project }) {
  const portrait = project.h > project.w;
  return (
    <span className="absolute inset-3 flex items-center justify-center">
      <span
        className="block overflow-hidden rounded-lg shadow-md"
        style={{ aspectRatio: `${project.w} / ${project.h}`, ...(portrait ? { height: "100%" } : { width: "100%", maxHeight: "100%" }) }}
      >
        <CanvasThumb project={project} width={360} />
      </span>
    </span>
  );
}

function TemplateCard({ entry, onUse, busy }) {
  const { template, project } = entry;
  return (
    <button
      type="button"
      onClick={() => onUse(template)}
      disabled={busy}
      className="group text-left disabled:opacity-60"
      aria-label={`Use the ${template.name} template`}
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-[#e9e9ec] transition-shadow group-hover:shadow-[0_10px_30px_rgba(16,16,20,0.14)]">
        <Framed project={project} />
        <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
          {template.kind === "video" ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
          {template.kind === "video" ? `${template.seconds}s · ${template.ratio}` : `Image · ${project.w}×${project.h}`}
        </span>
        <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center bg-gradient-to-t from-black/60 to-transparent pb-3 pt-8 text-[12px] font-semibold text-white transition-transform group-hover:translate-y-0">
          Use this template
        </span>
      </span>
      <span className="mt-2 block text-[13px] font-semibold text-[#141418]">{template.name}</span>
      <span className="block text-[11.5px] leading-snug text-[#6f6f78]">{template.desc}</span>
    </button>
  );
}

function ProjectCard({ item, onOpen, onDelete }) {
  return (
    <div className="group relative">
      <button type="button" onClick={() => onOpen(item.row.id)} className="block w-full text-left">
        <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-[#e9e9ec] transition-shadow group-hover:shadow-[0_10px_30px_rgba(16,16,20,0.14)]">
          <Framed project={item.project} />
        </span>
        <span className="mt-2 block truncate text-[13px] font-semibold text-[#141418]">{item.project.name}</span>
        <span className="block text-[11.5px] text-[#6f6f78]">
          {isImageProject(item.project) ? `Image · ${item.project.w}×${item.project.h}` : `Video · ${item.project.ratio}`} · Edited {when(item.row.updated_date)}
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Options for ${item.project.name}`}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-[#2a2a30] opacity-0 shadow-sm transition-opacity hover:bg-white group-hover:opacity-100 focus:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onDelete(item)} className="text-red-600">
            <Trash2 className="mr-2 h-4 w-4" /> Delete design
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AudioRow({ item }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef(null);
  useEffect(() => () => ref.current?.pause(), []);
  const toggle = () => {
    if (!ref.current) {
      ref.current = new Audio(item.src);
      ref.current.onended = () => setPlaying(false);
    }
    if (playing) ref.current.pause();
    else ref.current.play().catch(() => toast.error("That track didn't load."));
    setPlaying(!playing);
  };
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-[#e8e8eb] bg-white p-3">
      <button type="button" onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} ${item.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#141418] text-white">
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[#141418]">{item.name}</p>
        <p className="text-[11.5px] text-[#6f6f78]">{item.mood} · royalty-free demo track</p>
      </div>
      <Music2 className="h-4 w-4 text-[#a0a0a8]" aria-hidden="true" />
    </li>
  );
}

function BrandKit() {
  const [brand, update] = useBrand();
  const [draft, setDraft] = useState("#6d4aff");
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl border border-[#e8e8eb] bg-white p-5">
        <h3 className="text-[14px] font-semibold">Brand colours</h3>
        <p className="mt-1 text-[12px] text-[#6f6f78]">These appear as one-click swatches for text, shapes and backgrounds in every design.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {brand.colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => update({ colors: brand.colors.filter((item) => item !== color) })}
              title={`Remove ${color}`}
              className="group relative h-12 w-12 rounded-xl border border-[#e8e8eb]"
              style={{ background: color }}
            >
              <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100">Remove</span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <input type="color" value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="New brand colour" className="h-9 w-12 cursor-pointer rounded-lg border border-[#e8e8eb] bg-white p-0.5" />
          <PillButton onClick={() => !brand.colors.includes(draft) && update({ colors: [...brand.colors, draft].slice(0, 12) })}>
            <Plus className="h-3.5 w-3.5" /> Add colour
          </PillButton>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e8e8eb] bg-white p-5">
        <h3 className="text-[14px] font-semibold">Brand fonts</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ["heading", "Headings"],
            ["body", "Body text"],
          ].map(([key, label]) => (
            <label key={key} className="block text-[12px] font-medium">
              {label}
              <select value={brand[key]} onChange={(event) => update({ [key]: event.target.value })} className={cn(inputClass, "mt-1.5 h-10 bg-[#f6f6f8]")}>
                {Object.entries(FONTS).map(([id, font]) => (
                  <option key={id} value={id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="mt-5 rounded-xl p-5 text-white" style={{ background: brand.colors[0] }}>
          <p className="text-[26px] leading-tight" style={{ fontFamily: FONTS[brand.heading].css, fontWeight: 800 }}>
            Your brand, everywhere
          </p>
          <p className="mt-1 text-[13px] opacity-80" style={{ fontFamily: FONTS[brand.body].css }}>
            Body copy uses your second font so every design feels like it belongs together.
          </p>
        </div>
      </section>
    </div>
  );
}

// The studio's home: start something new, pick a template, reopen a project and
// manage the brand kit and asset libraries.
export default function Dashboard({ tab }) {
  const navigate = useNavigate();
  const [designs, setDesigns] = useState(null);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [category, setCategory] = useState("All");
  const [kind, setKind] = useState("all");
  const [custom, setCustom] = useState(null);
  const [query, setQuery] = useState("");

  const templates = useMemo(() => TEMPLATES.map((template) => ({ template, project: template.build() })), []);

  useEffect(() => {
    loadStudioFonts();
  }, []);

  useEffect(() => {
    let alive = true;
    listDesigns()
      .then((items) => alive && setDesigns(items))
      .catch((loadError) => alive && setError(loadError?.message || "We couldn't load your designs."));
    return () => {
      alive = false;
    };
  }, []);

  const open = (id) => navigate({ to: "/design/$bookId", params: { bookId: id } });

  const start = async (project) => {
    setStarting(true);
    try {
      const row = await createDesign(project);
      open(row.id);
    } catch (startError) {
      toast.error(startError?.message || "We couldn't start that design.");
      setStarting(false);
    }
  };

  const startImage = (preset) =>
    start(newProject({ name: `Untitled ${preset.label.toLowerCase()}`, ratio: preset.ratio, bg: "#ffffff", mode: "image" }));

  const startCustom = async () => {
    const w = Math.round(Number(custom.w));
    const h = Math.round(Number(custom.h));
    if (!(w >= 100 && w <= 4000 && h >= 100 && h <= 4000)) {
      toast.error("Use a width and height between 100 and 4000 pixels.");
      return;
    }
    const project = newProject({ name: "Untitled design", ratio: "ig-post", bg: "#ffffff", mode: "image" });
    start({ ...project, w, h, ratio: "custom" });
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.project.name}”? This can't be undone.`)) return;
    try {
      await removeDesign(item.row);
      setDesigns((list) => list.filter((entry) => entry.row.id !== item.row.id));
      toast.success("Design deleted");
    } catch (removeError) {
      toast.error(removeError?.message || "We couldn't delete that design.");
    }
  };

  const needle = query.trim().toLowerCase();
  const shownTemplates = templates.filter(
    ({ template }) =>
      (category === "All" || template.category === category) &&
      (kind === "all" || template.kind === kind) &&
      (!needle || `${template.name} ${template.desc} ${template.category}`.toLowerCase().includes(needle))
  );
  const shownDesigns = (designs || []).filter((item) => !needle || item.project.name.toLowerCase().includes(needle));
  const uploads = [...new Map((designs || []).flatMap((item) => item.project.uploads || []).map((upload) => [upload.src, upload])).values()];

  const grid = "grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="flex h-[100svh] w-full overflow-hidden bg-[#f1f1f3] text-[#141418]">
      <StudioRail active={tab} className="hidden md:flex" />
      <main className="min-w-0 flex-1 p-2 md:py-2 md:pl-0 md:pr-2">
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e8e8eb] bg-white">
          {/* On a phone the rail becomes a strip of tabs above the page. */}
          <nav aria-label="Design studio" className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#eeeef0] px-2 py-1.5 [scrollbar-width:none] md:hidden">
            <Link
              to="/home"
              aria-label="Back to the workspace"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#6f6f78]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            {RAIL_ITEMS.map((item) => (
              <Link
                key={item.id}
                to="/design"
                search={{ tab: item.id }}
                aria-current={tab === item.id ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium",
                  tab === item.id ? "bg-[#f1f1f3] text-[#141418]" : "text-[#6f6f78]"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#eeeef0] px-4 py-3 sm:px-6 sm:py-4">
            <h1 className="text-[18px] font-semibold tracking-tight">{TITLES[tab]}</h1>
            <label className="ml-auto hidden w-[min(320px,34vw)] items-center gap-2 rounded-xl border border-[#e8e8eb] bg-white px-3 py-2 text-[#8a8a93] focus-within:border-[#141418] md:flex">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search designs and templates" aria-label="Search" className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[#141418] outline-none placeholder:text-[#a0a0a8]" />
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger disabled={starting} className="ml-auto flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#141418] px-3 text-[12.5px] font-semibold text-white hover:bg-[#2a2a30] disabled:opacity-60 md:ml-0 md:px-4">
                {starting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} New design
                <ChevronDown className="h-3 w-3 opacity-70" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <p className="px-2 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]">Images</p>
                {IMAGE_PRESETS.map((preset) => (
                  <DropdownMenuItem key={preset.id} onClick={() => startImage(preset)}>
                    <span className="flex w-full items-center justify-between">
                      {preset.label}
                      <span className="text-[11px] text-[#8a8a93]">{preset.hint}</span>
                    </span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onClick={() => setCustom({ w: 1080, h: 1080 })}>Custom size…</DropdownMenuItem>
                <p className="px-2 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]">Videos</p>
                {CREATE_PRESETS.map((preset) => (
                  <DropdownMenuItem key={preset.id} onClick={() => start(newProject({ name: `Untitled ${preset.label.toLowerCase()}`, ratio: preset.ratio }))}>
                    <span className="flex w-full items-center justify-between">
                      {preset.label}
                      <span className="text-[11px] text-[#8a8a93]">{preset.hint}</span>
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
            {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-[13px] text-red-700">{error}</p>}

            {tab === "home" && (
              <div className="space-y-9">
                <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#16161b] via-[#25212f] to-[#3b2a5a] p-5 text-white sm:p-7">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/60">Design Studio</p>
                  <h2 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">What will you create today?</h2>
                  <p className="mt-1.5 max-w-xl text-[13.5px] text-white/70">Edit videos on a real timeline, design images and posters, or let AI build a first draft from a description.</p>
                  <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">Design an image</p>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={starting}
                        onClick={() => startImage(preset)}
                        className="flex items-center gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2.5 text-left backdrop-blur transition-colors hover:bg-white/20 disabled:opacity-60"
                      >
                        <span className="rounded-[4px] border-2 border-white/80" style={{ width: preset.size.w >= preset.size.h ? 24 : (24 * preset.size.w) / preset.size.h, height: preset.size.h >= preset.size.w ? 24 : (24 * preset.size.h) / preset.size.w }} />
                        <span>
                          <span className="block text-[13px] font-semibold">{preset.label}</span>
                          <span className="block text-[11px] text-white/60">{preset.hint}</span>
                        </span>
                      </button>
                    ))}
                    <button type="button" onClick={() => setCustom({ w: 1080, h: 1080 })} className="flex items-center gap-2 rounded-2xl border border-dashed border-white/40 px-3.5 py-2.5 text-[13px] font-semibold text-white/90 hover:bg-white/10">
                      <Plus className="h-4 w-4" /> Custom size
                    </button>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">Edit a video</p>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {CREATE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={starting}
                        onClick={() => start(newProject({ name: `Untitled ${preset.label.toLowerCase()}`, ratio: preset.ratio }))}
                        className="flex items-center gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2.5 text-left backdrop-blur transition-colors hover:bg-white/20 disabled:opacity-60"
                      >
                        <Film className="h-4 w-4 text-white/80" aria-hidden="true" />
                        <span>
                          <span className="block text-[13px] font-semibold">{preset.label}</span>
                          <span className="block text-[11px] text-white/60">{preset.hint}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <SectionHead title="Start from a template" action="See all" onAction={() => navigate({ to: "/design", search: { tab: "templates" } })} />
                  <div className={grid}>
                    {templates.slice(0, 4).map((entry) => (
                      <TemplateCard key={entry.template.id} entry={entry} busy={starting} onUse={(template) => start(template.build())} />
                    ))}
                  </div>
                </section>

                <section>
                  <SectionHead title="Recent projects" action={designs?.length ? "See all" : undefined} onAction={() => navigate({ to: "/design", search: { tab: "projects" } })} />
                  {!designs && !error && <p className="text-[13px] text-[#6f6f78]">Loading your projects…</p>}
                  {designs && !shownDesigns.length && <p className="rounded-2xl bg-[#f6f6f8] p-5 text-[13px] text-[#6f6f78]">Nothing here yet — pick a template above to make your first design.</p>}
                  <div className={grid}>
                    {shownDesigns.slice(0, 4).map((item) => (
                      <ProjectCard key={item.row.id} item={item} onOpen={open} onDelete={remove} />
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "projects" && (
              <>
                {designs && !shownDesigns.length && (
                  <div className="mx-auto mt-16 max-w-sm text-center">
                    <p className="text-[15px] font-semibold">No projects yet</p>
                    <p className="mt-1 text-[13px] text-[#6f6f78]">Start with a template and your work will be saved here automatically.</p>
                    <PillButton dark className="mt-4" onClick={() => navigate({ to: "/design", search: { tab: "templates" } })}>
                      Browse templates
                    </PillButton>
                  </div>
                )}
                {!designs && !error && <p className="text-[13px] text-[#6f6f78]">Loading your projects…</p>}
                <div className={grid}>
                  {shownDesigns.map((item) => (
                    <ProjectCard key={item.row.id} item={item} onOpen={open} onDelete={remove} />
                  ))}
                </div>
              </>
            )}

            {tab === "templates" && (
              <>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {[
                    ["all", "All types"],
                    ["image", "Images"],
                    ["video", "Videos"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setKind(id)}
                      aria-pressed={kind === id}
                      className={cn("rounded-lg border px-3 py-1 text-[12px] font-semibold", kind === id ? "border-[#141418] bg-[#141418] text-white" : "border-[#e8e8eb] bg-white text-[#4a4a52] hover:bg-[#f3f3f5]")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mb-5 flex flex-wrap gap-1.5">
                  {TEMPLATE_CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={category === item}
                      className={cn("rounded-full px-3.5 py-1.5 text-[12.5px] font-medium", category === item ? "bg-[#141418] text-white" : "bg-[#f1f1f3] text-[#4a4a52] hover:bg-[#e9e9ec]")}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className={grid}>
                  {shownTemplates.map((entry) => (
                    <TemplateCard key={entry.template.id} entry={entry} busy={starting} onUse={(template) => start(template.build())} />
                  ))}
                </div>
                {!shownTemplates.length && <p className="py-10 text-center text-[13px] text-[#6f6f78]">No templates match “{query}”.</p>}
              </>
            )}

            {tab === "brand" && <BrandKit />}

            {tab === "assets" && (
              <div className="space-y-9">
                <section>
                  <SectionHead title="Your uploads" />
                  {uploads.length ? (
                    <div className="grid grid-cols-3 gap-3 md:grid-cols-5 xl:grid-cols-6">
                      {uploads.map((item) => (
                        <figure key={item.src}>
                          {item.thumb || item.type === "image" ? (
                            <img src={item.thumb || item.src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                          ) : (
                            <video src={`${item.src}#t=0.5`} muted preload="metadata" className="aspect-[4/3] w-full rounded-xl bg-black object-cover" />
                          )}
                          <figcaption className="mt-1 truncate text-[11.5px] text-[#4a4a52]">{item.label}</figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-[#f6f6f8] p-5 text-[13px] text-[#6f6f78]">Files you import in the editor appear here.</p>
                  )}
                </section>
                {[
                  ["Stock footage", VIDEOS],
                  ["Stock photos", PHOTOS],
                ].map(([title, list]) => (
                  <section key={title}>
                    <SectionHead title={title} />
                    <div className="grid grid-cols-3 gap-3 md:grid-cols-5 xl:grid-cols-6">
                      {list
                        .filter((item) => !needle || item.label.toLowerCase().includes(needle) || item.tags.includes(needle))
                        .map((item) => (
                          <figure key={item.id}>
                            <img src={item.thumb} alt={item.name} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                            <figcaption className="mt-1 truncate text-[11.5px] text-[#4a4a52]">{item.label}</figcaption>
                          </figure>
                        ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {tab === "audio" && (
              <ul className="grid gap-3 lg:grid-cols-2">
                {AUDIO.filter((item) => !needle || item.name.toLowerCase().includes(needle) || item.mood.toLowerCase().includes(needle)).map((item) => (
                  <AudioRow key={item.id} item={item} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
      {custom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-label="Custom size">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-[15px] font-semibold">Custom size</h2>
            <p className="mt-1 text-[12px] text-[#6f6f78]">Set the width and height in pixels (100–4000).</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ["w", "Width"],
                ["h", "Height"],
              ].map(([key, label]) => (
                <label key={key} className="block text-[12px] font-medium">
                  {label}
                  <input type="number" min={100} max={4000} value={custom[key]} onChange={(event) => setCustom({ ...custom, [key]: event.target.value })} className={cn(inputClass, "mt-1.5 h-10")} />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {IMAGE_SIZES.slice(0, 8).map((size) => (
                <button key={size.id} type="button" onClick={() => setCustom({ w: size.w, h: size.h })} className="rounded-full bg-[#f1f1f3] px-2.5 py-1 text-[11px] font-medium text-[#4a4a52] hover:bg-[#e9e9ec]">
                  {size.label}
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <PillButton onClick={() => setCustom(null)}>Cancel</PillButton>
              <PillButton dark disabled={starting} onClick={startCustom}>
                Create design
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
