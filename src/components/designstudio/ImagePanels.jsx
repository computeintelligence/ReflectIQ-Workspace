import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Image as ImageIcon, Layers, LayoutTemplate, Lock, LockOpen, Shapes, SlidersHorizontal, Trash2, Type, Upload } from "lucide-react";
import CanvasThumb from "@/components/designstudio/CanvasThumb";
import { EffectsPanel, Heading, TextPanel } from "@/components/designstudio/LeftPanel";
import MediaPanel from "@/components/designstudio/MediaPanel";
import UploadsPanel from "@/components/designstudio/UploadsPanel";
import { Panel, TabStrip } from "@/components/designstudio/ui";
import { SHAPES, STICKERS, STILL_SHAPES } from "@/lib/studio/library";
import { layersOf } from "@/lib/studio/project";
import { SHAPE_PATHS } from "@/lib/studio/render";
import { TEMPLATES } from "@/lib/studio/templates";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "text", label: "Text", icon: Type },
  { id: "photos", label: "Photos", icon: ImageIcon },
  { id: "uploads", label: "Uploads", icon: Upload },
  { id: "filters", label: "Effects", icon: SlidersHorizontal },
  { id: "layers", label: "Layers", icon: Layers },
];

function ShapeGlyph({ shape }) {
  const outline = SHAPE_PATHS[shape.shape];
  const fill = shape.grad ? shape.grad[0] : shape.fill;
  if (outline) {
    return (
      <svg viewBox="0 0 100 100" className="h-7 w-7" aria-hidden="true">
        <path d={outline} fill={fill} stroke={shape.stroke} strokeWidth={shape.stroke ? 5 : 0} strokeLinejoin="round" />
      </svg>
    );
  }
  const round = shape.shape === "ellipse";
  return (
    <span
      className="block"
      style={{
        width: round ? 26 : Math.max(8, Math.min(30, shape.w * 44)),
        height: round ? 26 : Math.max(3, Math.min(30, shape.h * 44)),
        background: shape.grad ? `linear-gradient(${shape.grad.join(",")})` : fill,
        border: shape.stroke ? `2px ${shape.dash ? "dashed" : "solid"} ${shape.stroke}` : undefined,
        borderRadius: round ? "999px" : `${(shape.radius || 0) * 30}px`,
        outline: fill === "#ffffff" || fill === "rgba(0,0,0,0)" ? "1px solid #d4d4d9" : undefined,
      }}
    />
  );
}

function TemplatesPanel({ onApply }) {
  const [category, setCategory] = useState("All");
  const entries = useMemo(() => TEMPLATES.filter((item) => item.kind === "image").map((template) => ({ template, project: template.build() })), []);
  const categories = ["All", ...new Set(entries.map((item) => item.template.category))];
  const shown = entries.filter((item) => category === "All" || item.template.category === category);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="no-scrollbar mb-2.5 flex gap-1 overflow-x-auto">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
            className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium", category === item ? "bg-[#141418] text-white" : "bg-[#f1f1f3] text-[#4a4a52] hover:bg-[#e9e9ec]")}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="columns-2 gap-2.5">
          {shown.map(({ template, project }) => (
            <button key={template.id} type="button" onClick={() => onApply(template)} title={`Use ${template.name}`} className="group mb-2.5 block w-full break-inside-avoid text-left">
              <span className="block overflow-hidden rounded-xl bg-[#e9e9ec] transition-shadow group-hover:shadow-[0_6px_18px_rgba(16,16,20,0.18)]">
                <CanvasThumb project={project} width={240} />
              </span>
              <span className="mt-1 block truncate text-[11px] font-medium text-[#141418]">{template.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ElementsPanel({ onShape, onSticker }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
      <Heading>Shapes</Heading>
      <div className="grid grid-cols-4 gap-2">
        {[...SHAPES.filter((item) => ["rect", "round", "circle", "pill"].includes(item.id)), ...STILL_SHAPES].map((shape) => (
          <button
            key={shape.id}
            type="button"
            onClick={() => onShape(shape)}
            title={`Add ${shape.label.toLowerCase()}`}
            className="flex aspect-square items-center justify-center rounded-xl bg-[#f1f1f3] transition-colors hover:bg-[#e9e9ec]"
          >
            <ShapeGlyph shape={shape} />
          </button>
        ))}
      </div>
      <Heading>
        <span className="mt-4 block">Overlays &amp; frames</span>
      </Heading>
      <div className="grid grid-cols-4 gap-2">
        {SHAPES.filter((item) => ["bar", "scrim", "tint", "frame"].includes(item.id)).map((shape) => (
          <button
            key={shape.id}
            type="button"
            onClick={() => onShape(shape)}
            title={`Add ${shape.label.toLowerCase()}`}
            className="flex aspect-square items-center justify-center rounded-xl bg-[#f1f1f3] transition-colors hover:bg-[#e9e9ec]"
          >
            <ShapeGlyph shape={shape} />
          </button>
        ))}
      </div>
      <Heading>
        <span className="mt-4 block">Stickers</span>
      </Heading>
      <div className="grid grid-cols-6 gap-1.5 pb-2">
        {STICKERS.map((emoji) => (
          <button key={emoji} type="button" onClick={() => onSticker(emoji)} aria-label={`Add ${emoji}`} className="flex aspect-square items-center justify-center rounded-lg bg-[#f6f6f8] text-[20px] transition-transform hover:scale-110 hover:bg-[#ececf0]">
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

function LayersPanel({ project, selectedId, onSelect, actions }) {
  const layers = layersOf(project).reverse();
  if (!layers.length) {
    return <p className="rounded-xl bg-[#f6f6f8] p-4 text-center text-[12px] text-[#6f6f78]">No layers yet. Add text, a photo or a shape and it appears here.</p>;
  }
  return (
    <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
      {layers.map(({ clip, track }) => (
        <li
          key={clip.id}
          className={cn("flex items-center gap-1.5 rounded-xl border p-1.5", clip.id === selectedId ? "border-[#1ab3c8] bg-[#f0fbfd]" : "border-[#e8e8eb] bg-white")}
        >
          <button type="button" onClick={() => onSelect(clip.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Select layer ${clip.label || clip.type}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f1f1f3] text-[11px] font-bold text-[#4a4a52]">
              {clip.type === "image" ? (
                <img src={clip.thumb || clip.src} alt="" className="h-full w-full object-cover" />
              ) : clip.type === "text" ? (
                "Aa"
              ) : (
                <span className="block h-4 w-4 rounded-sm" style={{ background: clip.grad ? clip.grad[0] : clip.fill || "#999", border: "1px solid #d4d4d9" }} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-medium text-[#141418]">{clip.type === "text" ? clip.text : clip.label || clip.type}</span>
              <span className="block text-[10.5px] capitalize text-[#8a8a93]">{clip.type}</span>
            </span>
          </button>
          <button type="button" aria-label="Move layer up" onClick={() => actions.reorder(clip.id, "up")} className="rounded p-1 text-[#6f6f78] hover:bg-[#f1f1f3]">
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label="Move layer down" onClick={() => actions.reorder(clip.id, "down")} className="rounded p-1 text-[#6f6f78] hover:bg-[#f1f1f3]">
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label={track.hidden ? "Show layer" : "Hide layer"} onClick={() => actions.toggleLayer(clip.id, "hidden")} className="rounded p-1 text-[#6f6f78] hover:bg-[#f1f1f3]">
            {track.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <button type="button" aria-label={track.locked ? "Unlock layer" : "Lock layer"} onClick={() => actions.toggleLayer(clip.id, "locked")} className="rounded p-1 text-[#6f6f78] hover:bg-[#f1f1f3]">
            {track.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
          </button>
          <button type="button" aria-label="Delete layer" onClick={() => actions.removeLayer(clip.id)} className="rounded p-1 text-[#6f6f78] hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

// The left toolkit for still designs.
export default function ImageLeftPanel({ project, selected, uploading, actions, tab, onTab }) {
  return (
    <Panel className="flex h-full min-h-0 w-full flex-col p-2.5">
      <TabStrip tabs={TABS} value={tab} onChange={onTab} className="mb-3 [&_button]:px-2 max-lg:[&_svg]:hidden" />
      {tab === "templates" && <TemplatesPanel onApply={actions.applyTemplate} />}
      {tab === "elements" && <ElementsPanel onShape={actions.addShape} onSticker={actions.addSticker} />}
      {tab === "text" && <TextPanel onText={actions.addText} noShapes />}
      {tab === "photos" && <MediaPanel only="image" uploads={(project.uploads || []).filter((item) => item.type === "image")} uploading={uploading} onAdd={actions.addMedia} onImport={actions.importFile} />}
      {tab === "uploads" && <UploadsPanel uploads={project.uploads || []} uploading={uploading} onAdd={actions.addMedia} onImport={actions.importFile} />}
      {tab === "filters" && <EffectsPanel onEffect={actions.addEffect} selected={selected} note="Effects colour the whole design. Select a photo to use its own filters and adjustments." />}
      {tab === "layers" && <LayersPanel project={project} selectedId={selected?.id} onSelect={actions.select} actions={actions} />}
    </Panel>
  );
}
