import { DECK_THEMES, deckFont } from "@/lib/deck-theme";
import { cn } from "@/lib/utils";

function Dot({ color }) {
  return <span className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />;
}

// One slide, drawn the way it will present: a title, bullets, a quote, a picture,
// a section break, two columns or a comparison. The deck's theme supplies the
// colours and the typeface unless the slide sets its own.
export default function SlideStage({ slide, scale = 1, className, theme }) {
  const palette = theme || DECK_THEMES[0];
  const accent = palette.accent;
  const fontFamily = deckFont(palette.font);
  const background = slide.background || palette.surface;
  const ink = slide.color || palette.primary;

  const lines = String(slide.body || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const half = Math.ceil(lines.length / 2);

  const shell = (children) => (
    <div
      className={cn("relative flex h-full w-full flex-col overflow-hidden", className)}
      style={{ background, color: ink, fontFamily }}
    >
      {children}
    </div>
  );

  if (slide.layout === "blank") return shell(null);

  if (slide.layout === "section") {
    return shell(
      <div className="flex h-full w-full flex-col justify-center px-10" style={{ background: `${accent}14` }}>
        <span className="mb-3 h-[4px] w-14 rounded-full" style={{ background: accent }} />
        <p className="font-extrabold leading-tight" style={{ fontSize: `${2.1 * scale}em` }}>
          {slide.title}
        </p>
        {lines.length > 0 && (
          <p className="mt-3 opacity-70" style={{ fontSize: `${0.95 * scale}em` }}>
            {lines.join(" ")}
          </p>
        )}
      </div>
    );
  }

  if (slide.layout === "two-column") {
    return shell(
      <div className="flex h-full w-full flex-col px-10 py-9">
        <p className="font-bold leading-tight" style={{ fontSize: `${1.6 * scale}em` }}>
          {slide.title}
        </p>
        <span className="mt-3 h-[3px] w-14 rounded-full" style={{ background: accent, opacity: 0.6 }} />
        <div className="mt-4 grid flex-1 grid-cols-2 gap-6" style={{ fontSize: `${0.9 * scale}em` }}>
          {[lines.slice(0, half), lines.slice(half)].map((column, side) => (
            <ul key={side} className="space-y-1.5">
              {column.map((line, index) => (
                <li key={`${line}-${index}`} className="flex gap-2">
                  <Dot color={accent} />
                  <span className="leading-snug">{line}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === "comparison") {
    return shell(
      <div className="flex h-full w-full flex-col px-10 py-9">
        <p className="font-bold leading-tight" style={{ fontSize: `${1.5 * scale}em` }}>
          {slide.title}
        </p>
        <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
          {[0, 1].map((side) => (
            <div
              key={side}
              className="rounded-xl border p-3"
              style={{ borderColor: `${accent}44`, background: side ? `${accent}0d` : "transparent" }}
            >
              <p
                className="font-semibold uppercase tracking-wide"
                style={{ color: accent, fontSize: `${0.62 * scale}em` }}
              >
                {side ? "Option B" : "Option A"}
              </p>
              <ul className="mt-2 space-y-1" style={{ fontSize: `${0.85 * scale}em` }}>
                {(side ? lines.slice(half) : lines.slice(0, half)).map((line, index) => (
                  <li key={`${line}-${index}`} className="flex gap-2">
                    <Dot color={accent} />
                    <span className="leading-snug">{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === "media") {
    return shell(
      <div className="flex h-full w-full">
        <div className="h-full w-1/2" style={{ background: `${accent}12` }}>
          {slide.image_url ? (
            <img src={slide.image_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center opacity-40" style={{ fontSize: `${0.8 * scale}em` }}>
              Add media
            </div>
          )}
        </div>
        <div className="flex w-1/2 flex-col justify-center px-7">
          <p className="font-bold leading-tight" style={{ fontSize: `${1.4 * scale}em` }}>
            {slide.title}
          </p>
          {lines.length > 0 && (
            <p className="mt-2 opacity-70" style={{ fontSize: `${0.85 * scale}em` }}>
              {lines.join(" ")}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (slide.layout === "image" && slide.image_url) {
    return shell(
      <div className="flex h-full w-full flex-col">
        <img src={slide.image_url} alt="" className="h-[70%] w-full object-cover" />
        <div className="flex flex-1 flex-col justify-center px-8">
          <p className="font-bold leading-tight" style={{ fontSize: `${1.4 * scale}em` }}>
            {slide.title}
          </p>
          {lines.length > 0 && (
            <p className="mt-1 opacity-70" style={{ fontSize: `${0.85 * scale}em` }}>
              {lines[0]}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (slide.layout === "quote") {
    return shell(
      <div className="flex h-full w-full flex-col justify-center px-10">
        <p className="font-semibold italic leading-snug" style={{ fontSize: `${1.9 * scale}em` }}>
          “{slide.title}”
        </p>
        {lines.length > 0 && (
          <p className="mt-3 opacity-60" style={{ fontSize: `${0.85 * scale}em` }}>
            {lines.join(" ")}
          </p>
        )}
      </div>
    );
  }

  if (slide.layout === "bullets") {
    return shell(
      <div className="flex h-full w-full flex-col px-10 py-9">
        <p className="font-bold leading-tight" style={{ fontSize: `${1.6 * scale}em` }}>
          {slide.title}
        </p>
        <span className="mt-3 h-[3px] w-14 rounded-full" style={{ background: accent, opacity: 0.6 }} />
        <ul className="mt-5 space-y-2.5">
          {lines.map((line, index) => (
            <li key={`${line}-${index}`} className="flex gap-2.5" style={{ fontSize: `${0.95 * scale}em` }}>
              <Dot color={accent} />
              <span className="leading-snug">{line}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return shell(
    <div className="flex h-full w-full flex-col justify-center px-10">
      <p className="font-extrabold leading-[1.1]" style={{ fontSize: `${2.2 * scale}em` }}>
        {slide.title}
      </p>
      {lines.length > 0 && (
        <p className="mt-3 opacity-70" style={{ fontSize: `${0.95 * scale}em` }}>
          {lines.join(" ")}
        </p>
      )}
    </div>
  );
}