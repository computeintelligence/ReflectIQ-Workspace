import { memo } from "react";
import { sceneOf, isFooter, PROMPTS, textToHtml, linesToHtml } from "@/lib/deck/model";
import { colorOf, fontStack, themeBackground } from "@/lib/deck/themes";
import { cleanHtml, safeHref } from "@/lib/deck/sanitize";
import { SHAPES } from "@/lib/deck/shapes";
import { chartSvg, svgUrl } from "@/lib/chartRender";
import RichText from "@/components/slides/RichText";
import { cn } from "@/lib/utils";

const VALIGN = { top: "flex-start", middle: "center", bottom: "flex-end" };

export function textStyle(el, theme) {
  return {
    fontFamily: fontStack(el.font),
    fontSize: el.size,
    color: colorOf(el.color, theme),
    fontWeight: el.bold ? 700 : 400,
    fontStyle: el.italic ? "italic" : "normal",
    textDecoration: [el.underline && "underline", el.strike && "line-through"].filter(Boolean).join(" ") || "none",
    textAlign: el.align,
    lineHeight: el.lh,
    letterSpacing: el.track ? `${el.track}px` : undefined,
    textTransform: el.caps ? "uppercase" : undefined,
    ...(el.outline ? { WebkitTextStroke: `${Math.max(1, el.size / 40)}px ${colorOf(el.outline, theme)}` } : {}),
    ...(el.glow ? { textShadow: `0 ${el.size / 24}px ${el.size / 7}px ${colorOf(el.glow, theme)}` } : {}),
  };
}

const todayText = () => new Date().toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });

function footText(el, { deck, index, editing }) {
  if (editing) return { date: todayText(), footer: "Footer", num: "<#>" }[el.ph];
  const f = deck.footer || {};
  if (f.skipTitle && index === 0) return "";
  if (el.ph === "date") return f.date ? f.dateText || todayText() : "";
  if (el.ph === "num") return f.num ? String(index + 1) : "";
  return f.footer ? f.text : "";
}

function TextBody({ el, theme, html, editor, prompt }) {
  return (
    <div className="flex h-full w-full" style={{ alignItems: VALIGN[el.valign], padding: el.pad }}>
      {editor ? (
        <RichText {...editor} html={html} list={el.list} style={textStyle(el, theme)} />
      ) : (
        <div
          className="deck-text w-full"
          data-list={el.list}
          style={{ ...textStyle(el, theme), ...(prompt ? { opacity: 0.92 } : {}) }}
          dangerouslySetInnerHTML={{ __html: cleanHtml(html || prompt) }}
        />
      )}
    </div>
  );
}

function ShapeArt({ el, theme }) {
  const shape = SHAPES[el.shape] || SHAPES.rect;
  const stroke = colorOf(el.stroke, theme);
  const width = el.strokeW || 0;
  const arrow = `arrow-${el.id}`;
  return (
    <svg width={el.w} height={el.h} viewBox={`0 0 ${el.w} ${el.h}`} className="absolute inset-0 overflow-visible" aria-hidden="true">
      {shape.line && (
        <defs>
          <marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={stroke} />
          </marker>
        </defs>
      )}
      <g transform={el.flip ? `translate(0 ${el.h}) scale(1 -1)` : undefined}>
        {shape.line && <path d={shape.d(el.w, el.h)} fill="none" stroke="transparent" strokeWidth={Math.max(18, width)} />}
        <path
          d={shape.d(el.w, el.h)}
          fill={shape.line ? "none" : colorOf(el.fill, theme)}
          fillRule="evenodd"
          stroke={width ? stroke : "none"}
          strokeWidth={width}
          strokeDasharray={{ dash: `${width * 4} ${width * 2}`, dot: `${width} ${width * 1.6}` }[el.dash]}
          strokeLinejoin="round"
          markerEnd={shape.end ? `url(#${arrow})` : undefined}
          markerStart={shape.start ? `url(#${arrow})` : undefined}
        />
      </g>
    </svg>
  );
}

function TableArt({ el, theme, editing, cell, onEdit }) {
  const look = { ...{ head: "a1", line: "#d4d4d8", band: true, header: true }, ...el.look };
  return (
    <div className="grid h-full w-full" style={{ gridTemplateRows: `repeat(${el.rows.length}, minmax(0, 1fr))`, ...textStyle(el, theme) }}>
      {el.rows.map((row, r) => (
        <div key={r} className="grid min-h-0" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
          {row.map((html, c) => {
            const top = look.header && r === 0;
            const active = cell && cell[0] === r && cell[1] === c;
            return (
              <div
                key={c}
                data-cell={`${r},${c}`}
                className="flex min-w-0 items-center overflow-hidden"
                style={{
                  padding: "4px 12px",
                  border: `1px solid ${colorOf(look.line, theme)}`,
                  background: top ? colorOf(look.head, theme) : look.band && r % 2 === 0 ? `${colorOf(look.head, theme)}1f` : "transparent",
                  color: top ? "#ffffff" : undefined,
                  fontWeight: top ? 700 : undefined,
                  boxShadow: active ? "inset 0 0 0 3px #2b66d4" : undefined,
                }}
              >
                {editing && active ? (
                  <RichText html={html} list="none" onChange={(value) => onEdit(r, c, value)} style={{}} />
                ) : (
                  <div className="deck-text w-full" dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ElementArt({ el, theme, urls, mode, edit }) {
  const editing = edit?.id === el.id;
  const editor = editing && el.type !== "table" ? { onChange: edit.onChange } : null;
  if (el.type === "image") {
    const url = el.uri ? urls[el.uri] || "" : el.url || "";
    if (!url) {
      return mode === "edit" ? (
        <div className="flex h-full w-full items-center justify-center bg-black/[0.04] text-center" style={{ fontSize: 22, color: colorOf("ink", theme) }}>
          {el.uri ? "Loading picture…" : PROMPTS.pic}
        </div>
      ) : null;
    }
    return (
      <div
        role="img"
        aria-label={el.alt || ""}
        className="h-full w-full"
        style={{
          backgroundImage: `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`, backgroundSize: el.fit === "stretch" ? "100% 100%" : el.fit || "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat",
          borderRadius: el.radius || 0, border: el.strokeW ? `${el.strokeW}px solid ${colorOf(el.stroke, theme)}` : undefined,
        }}
      />
    );
  }
  if (el.type === "chart") return <img src={svgUrl(chartSvg(el.chart))} alt={el.alt || el.chart.title || "Chart"} draggable={false} className="h-full w-full" />;
  if (el.type === "table") return <TableArt el={el} theme={theme} editing={editing} cell={editing ? edit.cell : null} onEdit={edit?.onCell} />;
  if (el.type === "ink") {
    return (
      <svg width="100%" height="100%" viewBox={`0 0 ${el.vb[0]} ${el.vb[1]}`} preserveAspectRatio="none" className="overflow-visible" style={{ mixBlendMode: el.marker ? "multiply" : undefined }} aria-hidden="true">
        <path d={el.d} fill="none" stroke={colorOf(el.stroke, theme)} strokeWidth={el.strokeW} strokeOpacity={el.marker ? 0.5 : 1} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  const prompt = mode === "edit" && !el.html && el.ph ? textToHtml(edit?.prompts?.[el.ph] || PROMPTS[el.ph] || "") : "";
  return (
    <>
      {el.type === "shape" && <ShapeArt el={el} theme={theme} />}
      {el.type === "text" && el.fill && <div className="absolute inset-0" style={{ background: colorOf(el.fill, theme), borderRadius: el.radius || 0 }} />}
      {(el.html || editor || prompt) && (
        <div className="absolute inset-0">
          <TextBody el={el} theme={theme} html={el.html} editor={editor} prompt={prompt} />
        </div>
      )}
    </>
  );
}

function Placed({ el, children, id, link }) {
  return (
    <div
      data-el={id}
      data-link={link || undefined}
      style={{ position: "absolute", left: el.x, top: el.y, width: el.w, height: el.h, opacity: el.opacity ?? 1, cursor: link ? "pointer" : undefined }}
    >
      <div className="relative h-full w-full" style={{ transform: el.rot ? `rotate(${el.rot}deg)` : undefined, filter: el.shadow ? "drop-shadow(0 8px 14px rgba(0,0,0,.28))" : undefined }}>
        {children}
      </div>
    </div>
  );
}

const MASTER_BODY = linesToHtml(["Click to edit Master text styles", "Second level", "Third level", "Fourth level", "Fifth level"].map((text, level) => ({ text, level })));
const MASTER_TEXT = { title: textToHtml("Click to edit Master title style"), body: MASTER_BODY, body2: MASTER_BODY, sub: textToHtml("Click to edit Master subtitle style"), cap: textToHtml("Click to edit Master text styles"), cap2: textToHtml("Click to edit Master text styles") };

// One slide at its true size. The canvas, the thumbnails, the show and every
// export draw this same component.
function SlideView({ deck, slide, index = 0, urls = {}, mode = "view", kind = "slide", edit }) {
  const { theme, size } = deck;
  const scene = sceneOf(deck, slide, kind);
  const master = kind !== "slide";
  const picture = String((scene.bg?.uri ? urls[scene.bg.uri] : scene.bg?.url) || "").replace(/["\\\n]/g, encodeURIComponent);
  const plain = scene.bg?.color || scene.bg?.gradient || picture;
  const dotted = mode === "edit" || master;
  return (
    <div
      className="relative overflow-hidden"
      style={{
        width: size.w, height: size.h, isolation: "isolate",
        backgroundColor: colorOf(scene.bg?.color || "paper", theme),
        backgroundImage: picture ? `url("${picture}")` : scene.bg?.gradient ? `linear-gradient(135deg, ${colorOf(scene.bg.gradient[0], theme)}, ${colorOf(scene.bg.gradient[1], theme)})` : plain ? "none" : themeBackground(theme),
        backgroundSize: "cover", backgroundPosition: "center",
      }}
    >
      {scene.deco.map((el) => (
        <Placed key={el.id} el={el}>
          <ElementArt el={el} theme={theme} urls={urls} mode="view" />
        </Placed>
      ))}
      {scene.feet.map((el) => {
        const words = footText(el, { deck, index });
        return words ? (
          <Placed key={el.id} el={el}>
            <TextBody el={el} theme={theme} html={textToHtml(words)} />
          </Placed>
        ) : null;
      })}
      {scene.elements.map((el) => {
        const shown = master && el.ph ? { ...el, html: isFooter(el.ph) ? textToHtml(footText(el, { deck, index, editing: true })) : MASTER_TEXT[el.ph] || "" } : el;
        return (
          <Placed key={el.id} el={shown} id={el.id} link={mode === "view" ? safeHref(el.link) : ""}>
            {dotted && el.ph && <div className={cn("pointer-events-none absolute inset-0 border-dashed border-[#6b6b6b]")} style={{ borderWidth: mode === "edit" ? "var(--hair, 1.5px)" : 4 }} />}
            <ElementArt el={shown} theme={theme} urls={urls} mode={mode} edit={edit} />
          </Placed>
        );
      })}
    </div>
  );
}

const Memo = memo(SlideView, (a, b) =>
  a.slide === b.slide && a.urls === b.urls && a.mode === b.mode && a.index === b.index && a.kind === b.kind && a.edit === b.edit &&
  a.deck.theme === b.deck.theme && a.deck.size === b.deck.size && a.deck.layouts === b.deck.layouts && a.deck.masters === b.deck.masters && a.deck.footer === b.deck.footer
);

export default Memo;

export function ScaledSlide({ width, className, ...props }) {
  const { w, h } = props.deck.size;
  const scale = width / w;
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ width, height: h * scale }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <Memo {...props} />
      </div>
    </div>
  );
}
