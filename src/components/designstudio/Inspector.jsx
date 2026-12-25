import { AlignCenter, AlignLeft, AlignRight, Bold, Copy, Italic, Trash2 } from "lucide-react";
import { StillCanvas, StillTools } from "@/components/designstudio/StillTools";
import { Color, Pick, Row, Section } from "@/components/designstudio/inspector-parts";
import { Field, IconButton, Range, inputClass } from "@/components/designstudio/ui";
import { EFFECTS, FILTERS, FONTS, TRANSITIONS } from "@/lib/studio/library";
import { RATIOS, isImageProject } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

function Canvas({ project, brand, onRatio, onBg, onMark, actions }) {
  if (isImageProject(project)) return <StillCanvas project={project} brand={brand} onBg={onBg} onMark={onMark} actions={actions} />;
  return (
    <div className="space-y-4">
      <Section title="Canvas">
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#f6f6f8] p-1">
          {RATIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onRatio(item.id)}
              className={cn(
                "rounded-lg py-1.5 text-[11.5px] font-medium",
                project.ratio === item.id ? "bg-white text-[#141418] shadow-sm" : "text-[#6f6f78]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Row label="Background">
          <div className="flex flex-wrap items-center gap-1.5">
            <Color label="Background colour" value={project.bg} onStart={onMark} onChange={onBg} />
            {brand.colors.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Use ${color}`}
                onClick={() => onBg(color, true)}
                className="h-6 w-6 rounded-full border border-[#e8e8eb]"
                style={{ background: color }}
              />
            ))}
          </div>
        </Row>
      </Section>
      <p className="rounded-xl bg-[#f6f6f8] px-3 py-2 text-[11.5px] leading-relaxed text-[#6f6f78]">
        Select a clip on the canvas or the timeline to edit its text, position, look and timing.
      </p>
    </div>
  );
}

export default function Inspector({ project, brand, selected, onPatch, onMark, onDuplicate, onDelete, onRatio, onBg, textRef, actions }) {
  if (!selected) return <Canvas project={project} brand={brand} onRatio={onRatio} onBg={onBg} onMark={onMark} actions={actions} />;
  const still = isImageProject(project);

  const clip = selected;
  const style = clip.style || {};
  const live = (patch) => onPatch(clip.id, patch, true);
  const commit = (patch) => onPatch(clip.id, patch, false);
  const liveStyle = (patch) => live({ style: patch });
  const commitStyle = (patch) => commit({ style: patch });
  const pct = (value) => `${Math.round(value * 100)}%`;
  const isVisual = clip.type !== "audio" && clip.type !== "effect";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]">{clip.type}</p>
          <p className="truncate text-[13px] font-semibold text-[#141418]">{clip.type === "text" ? clip.text : clip.label}</p>
        </div>
        <div className="flex gap-1.5">
          <IconButton label="Duplicate" onClick={onDuplicate}>
            <Copy className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Delete" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {clip.type === "text" && (
        <Section title="Text">
          <textarea
            ref={textRef}
            aria-label="Text"
            value={clip.text}
            rows={3}
            onFocus={onMark}
            onChange={(event) => live({ text: event.target.value, label: event.target.value.slice(0, 28) })}
            className={cn(inputClass, "resize-none bg-[#f6f6f8]")}
          />
          <Row label="Font">
            <Pick value={style.font || "sans"} onChange={(value) => commitStyle({ font: value })}>
              {Object.entries(FONTS).map(([id, font]) => (
                <option key={id} value={id}>
                  {font.label}
                </option>
              ))}
            </Pick>
          </Row>
          <Row label="Size" value={`${Math.round((style.size || 0.06) * 100)}`}>
            <Range label="Text size" min={0.015} max={0.25} step={0.005} value={style.size || 0.06} onStart={onMark} onChange={(value) => liveStyle({ size: value })} />
          </Row>
          <Row label="Letter spacing" value={`${Math.round((style.track || 0) * 100)}`}>
            <Range label="Letter spacing" min={0} max={0.5} step={0.01} value={style.track || 0} onStart={onMark} onChange={(value) => liveStyle({ track: value })} />
          </Row>
          <Row label="Line height" value={(style.leading || 1.22).toFixed(2)}>
            <Range label="Line height" min={0.8} max={2} step={0.02} value={style.leading || 1.22} onStart={onMark} onChange={(value) => liveStyle({ leading: value })} />
          </Row>
          <div className="flex items-center gap-1.5">
            <IconButton label="Bold" active={(style.weight || 400) >= 700} onClick={() => commitStyle({ weight: (style.weight || 400) >= 700 ? 400 : 800 })}>
              <Bold className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="Italic" active={style.italic} onClick={() => commitStyle({ italic: !style.italic })}>
              <Italic className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="Uppercase" active={style.upper} onClick={() => commitStyle({ upper: !style.upper })}>
              <span className="text-[10px] font-bold">AA</span>
            </IconButton>
            <span className="mx-0.5 h-5 w-px bg-[#e8e8eb]" />
            {[
              ["left", AlignLeft],
              ["center", AlignCenter],
              ["right", AlignRight],
            ].map(([id, Icon]) => (
              <IconButton key={id} label={`Align ${id}`} active={(style.align || "center") === id} onClick={() => commitStyle({ align: id })}>
                <Icon className="h-3.5 w-3.5" />
              </IconButton>
            ))}
          </div>
          <Row label="Colour">
            <div className="flex flex-wrap items-center gap-1.5">
              <Color label="Text colour" value={style.color} onStart={onMark} onChange={(value) => liveStyle({ color: value })} />
              {brand.colors.map((color) => (
                <button key={color} type="button" aria-label={`Use ${color}`} onClick={() => commitStyle({ color })} className="h-6 w-6 rounded-full border border-[#e8e8eb]" style={{ background: color }} />
              ))}
            </div>
          </Row>
          <label className="flex cursor-pointer items-center justify-between text-[12px] font-medium text-[#141418]">
            Highlight behind text
            <input
              type="checkbox"
              checked={Boolean(style.bg)}
              onChange={(event) => commitStyle({ bg: event.target.checked ? "rgba(20,20,22,0.72)" : null, radius: style.radius ?? 0.25 })}
              className="h-3.5 w-3.5 accent-[#141418]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between text-[12px] font-medium text-[#141418]">
            Shadow
            <input type="checkbox" checked={Boolean(style.shadow)} onChange={(event) => commitStyle({ shadow: event.target.checked })} className="h-3.5 w-3.5 accent-[#141418]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between text-[12px] font-medium text-[#141418]">
            Outline
            <input
              type="checkbox"
              checked={Boolean(style.stroke)}
              onChange={(event) => commitStyle({ stroke: event.target.checked ? "#111111" : null, strokeW: style.strokeW || 0.01 })}
              className="h-3.5 w-3.5 accent-[#141418]"
            />
          </label>
          {style.stroke && (
            <Row label="Outline colour">
              <Color label="Outline colour" value={style.stroke} onStart={onMark} onChange={(value) => liveStyle({ stroke: value })} />
            </Row>
          )}
          {!still && (
            <Row label="Entrance">
              <Pick value={style.anim || "none"} onChange={(value) => commitStyle({ anim: value })}>
                <option value="none">None</option>
                <option value="rise">Rise</option>
                <option value="pop">Pop</option>
                <option value="type">Typewriter</option>
              </Pick>
            </Row>
          )}
        </Section>
      )}

      {clip.type === "shape" && (
        <Section title="Shape">
          <Row label="Fill">
            <div className="flex flex-wrap items-center gap-1.5">
              <Color label="Fill colour" value={clip.fill} onStart={onMark} onChange={(value) => live({ fill: value, grad: null })} />
              {brand.colors.map((color) => (
                <button key={color} type="button" aria-label={`Use ${color}`} onClick={() => commit({ fill: color, grad: null })} className="h-6 w-6 rounded-full border border-[#e8e8eb]" style={{ background: color }} />
              ))}
            </div>
          </Row>
          {(clip.shape === "rect" || !clip.shape) && (
            <Row label="Corner radius" value={pct(clip.radius || 0)}>
              <Range label="Corner radius" min={0} max={0.5} value={clip.radius || 0} onStart={onMark} onChange={(value) => live({ radius: value })} />
            </Row>
          )}
        </Section>
      )}

      {clip.type === "effect" && (
        <Section title="Effect">
          <Pick value={clip.effect} onChange={(value) => commit({ effect: value, label: EFFECTS.find((item) => item.id === value)?.label })}>
            {EFFECTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Pick>
          <Row label="Intensity" value={pct(clip.intensity ?? 1)}>
            <Range label="Intensity" min={0} max={1} value={clip.intensity ?? 1} onStart={onMark} onChange={(value) => live({ intensity: value })} />
          </Row>
        </Section>
      )}

      {(clip.type === "video" || clip.type === "image") && (
        <Section title="Look">
          {!still && (
            <Row label="Filter">
              <Pick value={clip.filter || "none"} onChange={(value) => commit({ filter: value })}>
                {FILTERS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Pick>
            </Row>
          )}
          <Row label="Fit">
            <Pick value={clip.fit || "cover"} onChange={(value) => commit({ fit: value })}>
              <option value="cover">Fill the frame</option>
              <option value="contain">Fit inside</option>
            </Pick>
          </Row>
          {clip.type === "image" && !still && (
            <label className="flex cursor-pointer items-center justify-between text-[12px] font-medium text-[#141418]">
              Slow zoom (Ken Burns)
              <input type="checkbox" checked={Boolean(clip.kenburns)} onChange={(event) => commit({ kenburns: event.target.checked })} className="h-3.5 w-3.5 accent-[#141418]" />
            </label>
          )}
          <Row label="Rounded corners" value={pct(clip.radius || 0)}>
            <Range label="Rounded corners" min={0} max={0.5} value={clip.radius || 0} onStart={onMark} onChange={(value) => live({ radius: value })} />
          </Row>
        </Section>
      )}

      {(clip.type === "video" || clip.type === "audio") && (
        <Section title="Sound">
          <Row label="Volume" value={pct(clip.volume ?? 1)}>
            <Range label="Volume" min={0} max={1} value={clip.volume ?? 1} onStart={onMark} onChange={(value) => live({ volume: value })} />
          </Row>
        </Section>
      )}

      {still && isVisual && <StillTools project={project} clip={clip} brand={brand} onPatch={onPatch} onMark={onMark} actions={actions} />}

      {isVisual && (
        <Section title="Position">
          <Row label="Opacity" value={pct(clip.opacity ?? 1)}>
            <Range label="Opacity" min={0} max={1} value={clip.opacity ?? 1} onStart={onMark} onChange={(value) => live({ opacity: value })} />
          </Row>
          <Row label="Rotation" value={`${Math.round(clip.rot || 0)}°`}>
            <Range label="Rotation" min={-180} max={180} step={1} value={clip.rot || 0} onStart={onMark} onChange={(value) => live({ rot: value })} />
          </Row>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["x", "Left"],
              ["y", "Top"],
              ["w", "Width"],
              ["h", "Height"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <input
                  type="number"
                  min={key === "w" || key === "h" ? 1 : -100}
                  max={200}
                  value={Math.round(clip[key] * 100)}
                  onFocus={onMark}
                  onChange={(event) => live({ [key]: Number(event.target.value) / 100 })}
                  className={cn(inputClass, "h-9 bg-[#f6f6f8]")}
                />
              </Field>
            ))}
          </div>
        </Section>
      )}

      {!still && clip.type !== "effect" && clip.type !== "audio" && (
        <Section title="Transitions">
          {[
            ["tin", "In"],
            ["tout", "Out"],
          ].map(([key, label]) => (
            <Row key={key} label={label}>
              <div className="flex gap-2">
                <Pick
                  value={clip[key]?.type || "none"}
                  onChange={(value) => commit({ [key]: value === "none" ? null : { type: value, dur: clip[key]?.dur || 0.6 } })}
                >
                  <option value="none">None</option>
                  {TRANSITIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </Pick>
              </div>
            </Row>
          ))}
        </Section>
      )}

      {!still && (
      <Section title="Timing">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start (s)">
            <input
              type="number"
              min={0}
              step={0.1}
              value={Number(clip.start.toFixed(2))}
              onFocus={onMark}
              onChange={(event) => live({ start: Math.max(0, Number(event.target.value)) })}
              className={cn(inputClass, "h-9 bg-[#f6f6f8]")}
            />
          </Field>
          <Field label="Length (s)">
            <input
              type="number"
              min={0.3}
              step={0.1}
              value={Number(clip.dur.toFixed(2))}
              onFocus={onMark}
              onChange={(event) => live({ dur: Math.max(0.3, Number(event.target.value)) })}
              className={cn(inputClass, "h-9 bg-[#f6f6f8]")}
            />
          </Field>
        </div>
      </Section>
      )}
    </div>
  );
}
