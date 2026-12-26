import { useContext, useEffect, useRef, useState } from "react";
import { ChevronDown, ImagePlus, Loader2, MoreHorizontal, Music2, Pause, Play, Search } from "lucide-react";
import { AssetActions } from "@/components/designstudio/media-helpers";
import { AUDIO, PHOTOS, VIDEOS } from "@/lib/studio/library";
import { probeDuration } from "@/lib/studio/media";
import { formatTime } from "@/lib/studio/project";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const FILTERS = [
  { id: "all", label: "All media" },
  { id: "video", label: "Videos" },
  { id: "image", label: "Photos" },
  { id: "audio", label: "Audio" },
];

function useDuration(item) {
  const [seconds, setSeconds] = useState(item.dur || 0);
  useEffect(() => {
    if (item.dur || item.type === "image") return undefined;
    let alive = true;
    probeDuration(item.src, item.type).then((value) => alive && setSeconds(value));
    return () => {
      alive = false;
    };
  }, [item]);
  return seconds;
}

export function Tile({ item, onAdd }) {
  const seconds = useDuration(item);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);
  const assets = useContext(AssetActions);

  useEffect(() => () => audioRef.current?.pause(), []);

  const togglePreview = (event) => {
    event.stopPropagation();
    if (!audioRef.current) {
      audioRef.current = new Audio(item.src);
      audioRef.current.onended = () => setPlaying(false);
    }
    if (playing) audioRef.current.pause();
    else audioRef.current.play().catch(() => {});
    setPlaying(!playing);
  };

  const onDragStart = (event) => {
    event.dataTransfer.setData("application/x-studio-item", JSON.stringify(item));
    event.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div className="relative min-w-0">
      {assets && (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`More options for ${item.label}`}
            className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#141418] shadow-sm hover:bg-white"
          >
            <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onAdd(item)}>Add to page</DropdownMenuItem>
            {item.type === "video" && <DropdownMenuItem onSelect={() => assets.editAsVideo(item)}>Edit as video</DropdownMenuItem>}
            {assets.canRemove(item) && <DropdownMenuItem onSelect={() => assets.remove(item)}>Remove from uploads</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <button
        type="button"
        draggable
        onDragStart={onDragStart}
        onClick={() => onAdd(item)}
        title={`Add ${item.label}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#f1f1f3] text-left"
      >
        {item.type === "audio" ? (
          <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#2b2b33] to-[#4a4a55] text-white">
            <Music2 className="h-6 w-6" aria-hidden="true" />
            <span className="text-[10px] font-medium opacity-70">{item.mood || "Music"}</span>
          </span>
        ) : item.thumb ? (
          <img src={item.thumb} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
        ) : (
          <video src={`${item.src}#t=0.5`} muted preload="metadata" className="h-full w-full object-cover" />
        )}
        {item.type !== "image" && seconds > 0 && (
          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">
            {formatTime(seconds, false)}
          </span>
        )}
        {item.type === "audio" && (
          <span
            role="button"
            tabIndex={0}
            aria-label={playing ? "Pause preview" : "Play preview"}
            onClick={togglePreview}
            onKeyDown={(event) => event.key === "Enter" && togglePreview(event)}
            className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#141418]"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </span>
        )}
      </button>
      <p className="mt-1.5 truncate text-[11.5px] font-medium text-[#141418]">{item.label}</p>
    </div>
  );
}

// The Media tab: search, a filter, an Import tile and the stock library.
export default function MediaPanel({ uploads, uploading, onAdd, onImport, defaultFilter = "all", only = null }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(defaultFilter);
  const fileRef = useRef(null);

  const needle = query.trim().toLowerCase();
  const items = [...uploads, ...VIDEOS, ...PHOTOS, ...AUDIO].filter(
    (item) =>
      (item.type !== "file" &&
      (only ? item.type === only : filter === "all" || item.type === filter)) &&
      (!needle || `${item.label} ${item.tags || ""} ${item.mood || ""}`.toLowerCase().includes(needle))
  );

  const pick = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    files.forEach((file) => onImport(file));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e8e8eb] bg-white px-3 py-2 text-[#8a8a93] focus-within:border-[#141418]">
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search media"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[#141418] outline-none placeholder:text-[#a0a0a8]"
          />
        </label>
        {!only && <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Filter media"
            className="flex h-[34px] items-center gap-1 rounded-xl border border-[#e8e8eb] bg-white px-2.5 text-[#2a2a30] hover:bg-[#f3f3f5]"
          >
            <FilterIcon />
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={filter} onValueChange={setFilter}>
              {FILTERS.map((option) => (
                <DropdownMenuRadioItem key={option.id} value={option.id}>
                  {option.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>}
      </div>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
          <div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className={cn(
                "flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-xl bg-[#f1f1f3] text-[12px] font-medium text-[#141418] transition-colors hover:bg-[#e9e9ec]",
                uploading && "opacity-60"
              )}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
              {uploading ? "Uploading…" : "Import"}
            </button>
            <p className="mt-1.5 truncate text-[11.5px] font-medium text-transparent">.</p>
            <input ref={fileRef} type="file" multiple accept={only === "image" ? "image/*" : only === "audio" ? "audio/*" : "image/*,video/*,audio/*"} className="hidden" onChange={pick} />
          </div>
          {items.map((item) => (
            <Tile key={item.id} item={item} onAdd={onAdd} />
          ))}
        </div>
        {!items.length && <p className="py-8 text-center text-[12px] text-[#8a8a93]">Nothing matches “{query}”.</p>}
      </div>
    </div>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M2 4h12M4 8h8M6.5 12h3" />
    </svg>
  );
}
