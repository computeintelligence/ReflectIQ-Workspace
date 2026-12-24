import { useRef, useState } from "react";
import { Clapperboard, Images, LayoutTemplate, Loader2, Play, Shapes, Type, Upload } from "lucide-react";
import { Image } from "@/components/ui/image";
import {
  ELEMENTS,
  PHOTOS,
  TEMPLATES,
  TEMPLATE_CATEGORIES,
  TEXT_PRESETS,
  VIDEOS,
} from "@/lib/design-kit";
import { cn } from "@/lib/utils";

// The gallery shows a small copy of each photo; the canvas gets the full one.
const small = (url) => String(url || "").replace("w=1600", "w=480");

const TABS = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "photos", label: "Photos", icon: Images },
  { id: "videos", label: "Videos", icon: Clapperboard },
  { id: "text", label: "Text", icon: Type },
  { id: "elements", label: "Elements", icon: Shapes },
];

function Tile({ children, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group overflow-hidden rounded-xl border border-line bg-surface text-left transition-colors hover:border-brand-violet/50 disabled:opacity-50"
    >
      {children}
      <span className="block truncate px-2 py-1.5 text-[11px] font-semibold text-ink">{label}</span>
    </button>
  );
}

// The studio's toolkit: the premium template catalogue and the live photo,
// video, type and element libraries that feed the canvas.
export default function DesignRail({
  onTemplate,
  onPhoto,
  onVideo,
  onText,
  onElement,
  onUpload,
  busy,
  ready = true,
  activeTemplate,
}) {
  const [tab, setTab] = useState("templates");
  const [category, setCategory] = useState("All");
  const fileRef = useRef(null);

  const templates =
    category === "All" ? TEMPLATES : TEMPLATES.filter((item) => item.category === category);

  const pickFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onUpload?.(file);
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-soft">
      <div className="flex items-center gap-1 border-b border-line px-2 py-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition-colors",
                active ? "bg-brand-violet/10 text-brand-violet" : "text-ink-muted hover:bg-muted hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
        {tab === "templates" && (
          <>
            <div className="no-scrollbar -mx-0.5 mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {TEMPLATE_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors",
                    category === item
                      ? "border-brand-violet bg-brand-violet text-white"
                      : "border-line text-ink-muted hover:border-brand-violet/40 hover:text-ink"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {templates.map((template) => (
                <Tile
                  key={template.id}
                  label={template.label}
                  disabled={busy || !ready}
                  onClick={() => onTemplate?.(template)}
                >
                  <span
                    className={cn(
                      "relative block aspect-[3/4] w-full overflow-hidden",
                      activeTemplate === template.id && "ring-2 ring-inset ring-brand-violet"
                    )}
                  >
                    <Image
                      src={small(template.media.thumb || template.media.url)}
                      alt={template.label}
                      fittingType="fill"
                      className="h-full w-full"
                    />
                    {template.media.kind === "video" && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90">
                          <Play className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
                        </span>
                      </span>
                    )}
                  </span>
                </Tile>
              ))}
            </div>
          </>
        )}

        {tab === "photos" && (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2 text-[11px] font-semibold text-ink-muted hover:border-brand-violet/50 hover:text-ink"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload your own
            </button>
            <div className="grid grid-cols-2 gap-2">
              {PHOTOS.map((item) => (
                <Tile key={item.id} label={item.label} disabled={busy || !ready} onClick={() => onPhoto?.(item.url)}>
                  <Image
                    src={small(item.url)}
                    alt={item.label}
                    fittingType="fill"
                    className="aspect-square w-full"
                  />
                </Tile>
              ))}
            </div>
          </>
        )}

        {tab === "videos" && (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2 text-[11px] font-semibold text-ink-muted hover:border-brand-violet/50 hover:text-ink"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload a clip
            </button>
            <div className="grid grid-cols-2 gap-2">
              {VIDEOS.map((item) => (
                <Tile key={item.id} label={item.label} disabled={busy || !ready} onClick={() => onVideo?.(item.url)}>
                  <span className="relative block aspect-[3/4] w-full overflow-hidden">
                    <Image src={item.thumb} alt={item.label} fittingType="fill" className="h-full w-full" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90">
                        <Play className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
                      </span>
                    </span>
                  </span>
                </Tile>
              ))}
            </div>
          </>
        )}

        {tab === "text" && (
          <div className="space-y-1.5">
            {TEXT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onText?.(preset)}
                className="w-full rounded-xl border border-line px-2.5 py-2 text-left transition-colors hover:border-brand-violet/50 hover:bg-brand-violet/5"
              >
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  {preset.label}
                </span>
                <span className="mt-0.5 block truncate text-sm font-semibold text-ink">{preset.sample}</span>
              </button>
            ))}
          </div>
        )}

        {tab === "elements" && (
          <div className="grid grid-cols-2 gap-2">
            {ELEMENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onElement?.(item)}
                className="rounded-xl border border-line p-2 text-left transition-colors hover:border-brand-violet/50"
              >
                <span className="flex h-12 items-center justify-center rounded-lg bg-canvas">
                  <span
                    style={{ background: item.color }}
                    className={cn(
                      "block",
                      item.shape === "ellipse" ? "h-7 w-7 rounded-full" : "h-2.5 w-12 rounded-sm"
                    )}
                  />
                </span>
                <span className="mt-1.5 block truncate text-[11px] font-semibold text-ink">{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        onChange={pickFile}
        className="hidden"
        aria-label="Upload media"
      />

      <div className="flex items-center gap-1.5 border-t border-line px-3 py-2 text-[10px] font-medium text-ink-muted">
        {!ready ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            Starting the canvas…
          </>
        ) : busy ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            Placing on the canvas…
          </>
        ) : (
          "Click anything to add it, then drag it on the canvas."
        )}
      </div>
    </aside>
  );
}