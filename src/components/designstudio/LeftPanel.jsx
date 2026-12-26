import { useState } from "react";
import { Clapperboard, LayoutTemplate, Music2, Shapes, Sparkles, Type, Upload, Wand2 } from "lucide-react";
import CreateTools from "@/components/designstudio/CreateTools";
import TemplatesPanel from "@/components/designstudio/TemplatesPanel";
import MediaPanel from "@/components/designstudio/MediaPanel";
import UploadsPanel from "@/components/designstudio/UploadsPanel";
import { Panel, TabStrip } from "@/components/designstudio/ui";
import { EFFECTS, FONTS, SHAPES, TEXT_PRESETS, TRANSITIONS } from "@/lib/studio/library";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "media", label: "Media", icon: Clapperboard },
  { id: "audio", label: "Audio", icon: Music2 },
  { id: "uploads", label: "Uploads", icon: Upload },
  { id: "text", label: "Text", icon: Type },
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "effects", label: "Effects", icon: Sparkles },
  { id: "transitions", label: "Transitions", icon: Wand2 },
];

export function Heading({ children }) {
  return <h3 className="mb-2 mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]">{children}</h3>;
}

export function TextPanel({ onText, onShape, noShapes = false }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
      <Heading>Text styles</Heading>
      <div className="grid grid-cols-2 gap-2">
        {TEXT_PRESETS.map((preset) => {
          const { style } = preset;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onText(preset)}
              title={`Add ${preset.label.toLowerCase()}`}
              className="flex h-[76px] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#26262d] to-[#45454f] p-2 text-center transition-transform hover:scale-[1.02]"
            >
              <span
                className="max-w-full truncate rounded px-1.5 leading-tight"
                style={{
                  fontFamily: FONTS[style.font].css,
                  fontWeight: style.weight,
                  fontStyle: style.italic ? "italic" : "normal",
                  color: style.color,
                  background: style.bg || "transparent",
                  fontSize: Math.min(22, Math.max(11, style.size * 150)),
                  textTransform: style.upper ? "uppercase" : "none",
                  letterSpacing: style.track ? `${style.track}em` : undefined,
                  WebkitTextStroke: style.stroke ? "1px #111" : undefined,
                }}
              >
                {preset.id === "display" ? "BIG SALE" : preset.label}
              </span>
            </button>
          );
        })}
      </div>

      {!noShapes && (<><Heading>
        <span className="mt-4 block">Shapes &amp; elements</span>
      </Heading>
      <div className="grid grid-cols-4 gap-2 pb-2">
        {SHAPES.map((shape) => (
          <button
            key={shape.id}
            type="button"
            onClick={() => onShape(shape)}
            title={`Add ${shape.label.toLowerCase()}`}
            className="flex aspect-square items-center justify-center rounded-xl bg-[#f1f1f3] transition-colors hover:bg-[#e9e9ec]"
          >
            <span
              className="block"
              style={{
                width: shape.shape === "ellipse" ? 26 : Math.max(8, Math.min(30, shape.w * 44)),
                height: shape.shape === "ellipse" ? 26 : Math.max(3, Math.min(30, shape.h * 44)),
                background: shape.grad ? `linear-gradient(${shape.grad.join(",")})` : shape.fill,
                border: shape.stroke ? `2px solid ${shape.stroke}` : undefined,
                borderRadius: shape.shape === "ellipse" ? "999px" : `${(shape.radius || 0) * 30}px`,
                outline: shape.fill === "#ffffff" || shape.fill === "rgba(0,0,0,0)" ? "1px solid #d4d4d9" : undefined,
              }}
            />
          </button>
        ))}
      </div></>)}
    </div>
  );
}

export function EffectsPanel({ onEffect, selected, note }) {
  const spanning = selected && (selected.type === "video" || selected.type === "image");
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
      <p className="mb-3 rounded-xl bg-[#f6f6f8] px-3 py-2 text-[11.5px] leading-relaxed text-[#6f6f78]">
        {note ||
          (spanning ? "The effect covers the selected clip." : "Select a clip to cover it, or the effect lands at the playhead.")}
      </p>
      <div className="grid grid-cols-2 gap-2.5 pb-2">
        {EFFECTS.map((effect) => (
          <button key={effect.id} type="button" onClick={() => onEffect(effect)} className="group text-left">
            <span
              className="flex aspect-[4/3] w-full items-end rounded-xl p-2 transition-transform group-hover:scale-[1.02]"
              style={{ background: effect.preview }}
            >
              <span className="rounded-md bg-black/35 px-1.5 py-0.5 text-[10px] font-medium text-white">Effect</span>
            </span>
            <span className="mt-1.5 block truncate text-[11.5px] font-medium text-[#141418]">{effect.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TransitionsPanel({ onTransition, selected }) {
  const [where, setWhere] = useState("in");
  const usable = selected && selected.type !== "audio" && selected.type !== "effect";
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
      <div className="mb-3 flex gap-1 rounded-xl bg-[#f3f3f5] p-1">
        {[
          ["in", "Start"],
          ["out", "End"],
          ["both", "Both"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setWhere(id)}
            className={cn(
              "flex-1 rounded-lg py-1 text-[11.5px] font-medium",
              where === id ? "bg-white text-[#141418] shadow-sm" : "text-[#6f6f78]"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-[11.5px] leading-relaxed text-[#6f6f78]">
        {usable ? "Pick a transition to apply to the selected clip." : "Select a clip on the timeline first."}
      </p>
      <div className="grid grid-cols-2 gap-2.5 pb-2">
        {TRANSITIONS.map((item) => (
          <button key={item.id} type="button" onClick={() => onTransition(item.id, where)} className="group text-left">
            <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#26262d]">
              <span className={cn("absolute inset-0 bg-gradient-to-br from-[#9b87ff] to-[#ff7ab6]", `studio-tr-${item.id}`)} />
            </span>
            <span className="mt-1.5 block truncate text-[11.5px] font-medium text-[#141418]">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// The left toolkit: media, text and shapes, effects and transitions.
export default function LeftPanel({ project, selected, uploading, actions, tab, onTab }) {
  return (
    <Panel className="flex h-full min-h-0 w-full flex-col p-2.5">
      <TabStrip tabs={TABS} value={tab} onChange={onTab} className="mb-3 [&_button]:px-2 max-lg:[&_svg]:hidden" />
      {tab === "templates" && <TemplatesPanel onApply={actions.applyTemplate} />}
      {tab === "media" && (
        <MediaPanel uploads={project.uploads || []} uploading={uploading} onAdd={actions.addMedia} onImport={actions.importFile} />
      )}
      {tab === "audio" && (
        <MediaPanel only="audio" uploads={(project.uploads || []).filter((item) => item.type === "audio")} uploading={uploading} onAdd={actions.addMedia} onImport={actions.importFile} />
      )}
      {tab === "uploads" && <UploadsPanel uploads={project.uploads || []} uploading={uploading} onAdd={actions.addMedia} onImport={actions.importFile} />}
      {tab === "text" && <TextPanel onText={actions.addText} onShape={actions.addShape} />}
      {tab === "elements" && (
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <CreateTools actions={actions} />
        </div>
      )}
      {tab === "effects" && <EffectsPanel onEffect={actions.addEffect} selected={selected} />}
      {tab === "transitions" && <TransitionsPanel onTransition={actions.applyTransition} selected={selected} />}
    </Panel>
  );
}
