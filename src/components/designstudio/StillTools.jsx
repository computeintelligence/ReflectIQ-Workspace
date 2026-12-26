import { useState } from "react";
import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Eye, EyeOff, FlipHorizontal2, FlipVertical2, Lock, LockOpen, Eraser, Loader2, RotateCw, ScanSearch } from "lucide-react";
import { Check, Color, Pick, Row, Section } from "@/components/designstudio/inspector-parts";
import { IconButton, PillButton, Range, inputClass } from "@/components/designstudio/ui";
import { BACKGROUNDS, BLENDS, FILTERS } from "@/lib/studio/library";
import { IMAGE_SIZES, findClip } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

const pct = (value) => `${Math.round(value * 100)}%`;

export const DEFAULT_ADJUST = { brightness: 1, contrast: 1, saturate: 1, hue: 0, sepia: 0, gray: 0, blur: 0 };

// What the design's background looks like: size, colour, gradient.
export function StillCanvas({ project, brand, onBg, onMark, actions }) {
  const [w, setW] = useState(project.w);
  const [h, setH] = useState(project.h);
  const groups = [...new Set(IMAGE_SIZES.map((item) => item.group))];

  return (
    <div className="space-y-4">
      <Section title="Canvas size">
        <Pick value={IMAGE_SIZES.some((item) => item.id === project.ratio) ? project.ratio : "custom"} onChange={(id) => id !== "custom" && actions.resizeCanvas(id)}>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {IMAGE_SIZES.filter((item) => item.group === group).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} · {item.w}×{item.h}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="custom">Custom · {project.w}×{project.h}</option>
        </Pick>
        <div className="flex items-end gap-2">
          <label className="block flex-1 text-[11.5px] font-medium">
            Width (px)
            <input type="number" min={100} max={4000} value={w} onChange={(event) => setW(Number(event.target.value))} className={cn(inputClass, "mt-1 h-9 bg-[#f6f6f8]")} />
          </label>
          <label className="block flex-1 text-[11.5px] font-medium">
            Height (px)
            <input type="number" min={100} max={4000} value={h} onChange={(event) => setH(Number(event.target.value))} className={cn(inputClass, "mt-1 h-9 bg-[#f6f6f8]")} />
          </label>
          <PillButton onClick={() => actions.setCanvasSize(w, h)} className="h-9 px-3">
            Resize
          </PillButton>
        </div>
      </Section>

      <Section title="Background">
        <div className="flex flex-wrap items-center gap-1.5">
          <Color label="Background colour" value={project.bg} onStart={onMark} onChange={(value) => onBg(value, false)} />
          {brand.colors.map((color) => (
            <button key={color} type="button" aria-label={`Use ${color}`} onClick={() => onBg(color, true)} className="h-6 w-6 rounded-full border border-[#e8e8eb]" style={{ background: color }} />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {BACKGROUNDS.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={`Background ${item.label}`}
              onClick={() => actions.setBackgroundFill(item)}
              className="aspect-square rounded-lg border border-[#e8e8eb]"
              style={{ background: item.grad ? `linear-gradient(${item.grad.deg}deg, ${item.grad.colors.join(",")})` : item.bg }}
            />
          ))}
        </div>
        {project.bgGrad && (
          <Row label="Gradient angle" value={`${Math.round(project.bgGrad.deg)}°`}>
            <Range label="Gradient angle" min={0} max={360} step={1} value={project.bgGrad.deg} onStart={onMark} onChange={(deg) => actions.liveBackgroundGrad({ ...project.bgGrad, deg })} />
          </Row>
        )}
      </Section>
      <p className="rounded-xl bg-[#f6f6f8] px-3 py-2 text-[11.5px] leading-relaxed text-[#6f6f78]">
        Click anything on the canvas to edit it. Drag to move, use the corner handles to resize and the round handle to rotate.
      </p>
    </div>
  );
}

function Slider({ label, field, adjust, min, max, step = 0.01, format, onLive, onMark }) {
  const value = adjust[field] ?? DEFAULT_ADJUST[field];
  return (
    <Row label={label} value={format ? format(value) : pct(value)}>
      <Range label={label} min={min} max={max} step={step} value={value} onStart={onMark} onChange={(next) => onLive({ adjust: { ...adjust, [field]: next } })} />
    </Row>
  );
}

// Everything a still layer offers beyond its basics: stacking, picture
// adjustments, crop, flips, shadow, outline and blending.
export function StillTools({ project, clip, brand, onPatch, onMark, actions }) {
  const found = findClip(project, clip.id);
  const track = found?.track;
  const live = (patch) => onPatch(clip.id, patch, true);
  const commit = (patch) => onPatch(clip.id, patch, false);
  const adjust = { ...DEFAULT_ADJUST, ...(clip.adjust || {}) };
  const crop = { zoom: 1, px: 0, py: 0, ...(clip.crop || {}) };
  const shadow = clip.shadow;
  const isPicture = clip.type === "image";
  const isShape = clip.type === "shape";

  return (
    <>
      {isPicture && (
        <Section title="Cut-out">
          <div className="grid grid-cols-2 gap-1.5">
            <PillButton onClick={() => actions.removeBg(clip.id)} disabled={Boolean(actions.magic)} className="h-9 gap-1.5 px-2">
              {actions.magic ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eraser className="h-3.5 w-3.5" />} Remove bg
            </PillButton>
            <PillButton onClick={() => actions.extractObjects(clip.id)} disabled={Boolean(actions.magic)} className="h-9 gap-1.5 px-2">
              <ScanSearch className="h-3.5 w-3.5" /> Extract
            </PillButton>
          </div>
          {actions.magic && <p role="status" className="text-[11px] text-[#5a3de0]">{actions.magic}</p>}
        </Section>
      )}
      <Section title="Layer">
        <div className="flex flex-wrap items-center gap-1.5">
          <IconButton label="Bring to front" onClick={() => actions.reorder(clip.id, "front")}>
            <ArrowUpToLine className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Bring forward" onClick={() => actions.reorder(clip.id, "up")}>
            <ArrowUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Send backward" onClick={() => actions.reorder(clip.id, "down")}>
            <ArrowDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Send to back" onClick={() => actions.reorder(clip.id, "back")}>
            <ArrowDownToLine className="h-3.5 w-3.5" />
          </IconButton>
          <span className="mx-0.5 h-5 w-px bg-[#e8e8eb]" />
          <IconButton label={track?.locked ? "Unlock layer" : "Lock layer"} active={track?.locked} onClick={() => actions.toggleLayer(clip.id, "locked")}>
            {track?.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
          </IconButton>
          <IconButton label={track?.hidden ? "Show layer" : "Hide layer"} active={track?.hidden} onClick={() => actions.toggleLayer(clip.id, "hidden")}>
            {track?.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </IconButton>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <IconButton label="Flip horizontally" active={clip.flipX} onClick={() => commit({ flipX: !clip.flipX })} disabled={!isPicture}>
            <FlipHorizontal2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Flip vertically" active={clip.flipY} onClick={() => commit({ flipY: !clip.flipY })} disabled={!isPicture}>
            <FlipVertical2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Rotate 90°" onClick={() => commit({ rot: (((clip.rot || 0) + 90 + 180) % 360) - 180 })}>
            <RotateCw className="h-3.5 w-3.5" />
          </IconButton>
          <PillButton onClick={() => commit({ x: 0, y: 0, w: 1, h: 1, rot: 0 })} className="h-8 px-2.5 text-[11.5px]">
            Fill canvas
          </PillButton>
        </div>
      </Section>

      {isPicture && (
        <>
          <Section title="Filters">
            <div className="grid grid-cols-3 gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => commit({ filter: item.id })}
                  className={cn("overflow-hidden rounded-lg border text-left", (clip.filter || "none") === item.id ? "border-[#141418]" : "border-[#e8e8eb]")}
                >
                  <span
                    className="block aspect-[4/3] w-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${clip.thumb || clip.src})`, filter: item.css }}
                  />
                  <span className="block truncate px-1 py-0.5 text-[10.5px] font-medium text-[#141418]">{item.label}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Adjust">
            <Slider label="Brightness" field="brightness" adjust={adjust} min={0.2} max={2} onLive={live} onMark={onMark} />
            <Slider label="Contrast" field="contrast" adjust={adjust} min={0.2} max={2} onLive={live} onMark={onMark} />
            <Slider label="Saturation" field="saturate" adjust={adjust} min={0} max={3} onLive={live} onMark={onMark} />
            <Slider label="Hue" field="hue" adjust={adjust} min={-180} max={180} step={1} format={(v) => `${Math.round(v)}°`} onLive={live} onMark={onMark} />
            <Slider label="Warmth (sepia)" field="sepia" adjust={adjust} min={0} max={1} onLive={live} onMark={onMark} />
            <Slider label="Black & white" field="gray" adjust={adjust} min={0} max={1} onLive={live} onMark={onMark} />
            <Slider label="Blur" field="blur" adjust={adjust} min={0} max={20} step={0.5} format={(v) => `${v}px`} onLive={live} onMark={onMark} />
            <PillButton onClick={() => commit({ adjust: null, filter: "none" })} className="h-8 w-full text-[11.5px]">
              Reset adjustments
            </PillButton>
          </Section>

          <div data-crop-controls>
          <Section title="Crop & position">
            <Row label="Zoom" value={`${crop.zoom.toFixed(2)}×`}>
              <Range label="Crop zoom" min={1} max={4} step={0.01} value={crop.zoom} onStart={onMark} onChange={(zoom) => live({ crop: { ...crop, zoom } })} />
            </Row>
            <Row label="Move left / right" value={pct(crop.px)}>
              <Range label="Crop horizontal" min={-1} max={1} step={0.01} value={crop.px} onStart={onMark} onChange={(px) => live({ crop: { ...crop, px } })} />
            </Row>
            <Row label="Move up / down" value={pct(crop.py)}>
              <Range label="Crop vertical" min={-1} max={1} step={0.01} value={crop.py} onStart={onMark} onChange={(py) => live({ crop: { ...crop, py } })} />
            </Row>
            <p className="text-[11px] leading-snug text-[#8a8a93]">Resize the frame on the canvas to crop; zoom and move to choose what stays inside it.</p>
          </Section>
          </div>
        </>
      )}

      {(isPicture || isShape) && (
        <Section title={isShape ? "Outline" : "Border"}>
          {isPicture && (
            <>
              <Check label="Border" checked={Boolean(clip.border)} onChange={(on) => commit({ border: on ? { color: "#ffffff", w: 0.01 } : null })} />
              {clip.border && (
                <>
                  <Row label="Colour">
                    <Color label="Border colour" value={clip.border.color} onStart={onMark} onChange={(color) => live({ border: { ...clip.border, color } })} />
                  </Row>
                  <Row label="Thickness" value={`${Math.round(clip.border.w * 1000) / 10}`}>
                    <Range label="Border thickness" min={0.002} max={0.05} step={0.001} value={clip.border.w} onStart={onMark} onChange={(w) => live({ border: { ...clip.border, w } })} />
                  </Row>
                </>
              )}
            </>
          )}
          {isShape && (
            <>
              <Check label="Outline" checked={Boolean(clip.stroke)} onChange={(on) => commit({ stroke: on ? "#111111" : null, strokeW: clip.strokeW || 0.006 })} />
              {clip.stroke && (
                <>
                  <Row label="Colour">
                    <Color label="Outline colour" value={clip.stroke} onStart={onMark} onChange={(stroke) => live({ stroke })} />
                  </Row>
                  <Row label="Thickness" value={`${Math.round((clip.strokeW || 0.006) * 1000) / 10}`}>
                    <Range label="Outline thickness" min={0.002} max={0.05} step={0.001} value={clip.strokeW || 0.006} onStart={onMark} onChange={(strokeW) => live({ strokeW })} />
                  </Row>
                </>
              )}
            </>
          )}
        </Section>
      )}

      {isShape && (
        <Section title="Gradient fill">
          <Check
            label="Use a gradient"
            checked={Boolean(clip.grad)}
            onChange={(on) => commit({ grad: on ? [clip.fill && /^#/.test(clip.fill) ? clip.fill : "#6d4aff", "#ff4d6d"] : null, gradDeg: clip.gradDeg ?? 135 })}
          />
          {clip.grad && (
            <>
              <div className="flex items-center gap-2">
                <Color label="Gradient start" value={clip.grad[0]} onStart={onMark} onChange={(c) => live({ grad: [c, clip.grad[1]] })} />
                <Color label="Gradient end" value={clip.grad[1]} onStart={onMark} onChange={(c) => live({ grad: [clip.grad[0], c] })} />
              </div>
              <Row label="Angle" value={`${Math.round(clip.gradDeg ?? 180)}°`}>
                <Range label="Gradient angle" min={0} max={360} step={1} value={clip.gradDeg ?? 180} onStart={onMark} onChange={(gradDeg) => live({ gradDeg })} />
              </Row>
            </>
          )}
        </Section>
      )}

      <Section title="Shadow & blend">
        <Check label="Drop shadow" checked={Boolean(shadow)} onChange={(on) => commit({ shadow: on ? { color: "rgba(0,0,0,0.45)", blur: 0.02, x: 0, y: 0.01 } : null })} />
        {shadow && (
          <>
            <Row label="Blur" value={pct(shadow.blur * 10)}>
              <Range label="Shadow blur" min={0} max={0.1} step={0.002} value={shadow.blur} onStart={onMark} onChange={(blur) => live({ shadow: { ...shadow, blur } })} />
            </Row>
            <Row label="Distance" value={pct(shadow.y * 10)}>
              <Range label="Shadow distance" min={-0.05} max={0.08} step={0.002} value={shadow.y} onStart={onMark} onChange={(y) => live({ shadow: { ...shadow, y } })} />
            </Row>
            <Row label="Colour">
              <Color label="Shadow colour" value="#000000" onStart={onMark} onChange={(color) => live({ shadow: { ...shadow, color } })} />
            </Row>
          </>
        )}
        <Row label="Blend mode">
          <Pick value={clip.blend || "normal"} onChange={(blend) => commit({ blend })}>
            {BLENDS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Pick>
        </Row>
      </Section>
    </>
  );
}
