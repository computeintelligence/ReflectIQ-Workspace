import { forwardRef } from "react";
import { DESIGN_FONTS, formatById, themeById } from "@/lib/design-presets";
import { cn } from "@/lib/utils";

// The poster itself. Everything is inline-styled from the saved design so the
// PNG export matches what the author sees, pixel for pixel.
const DesignCanvas = forwardRef(function DesignCanvas({ design, className }, ref) {
  const format = formatById(design.format);
  const theme = themeById(design.theme);
  const font = DESIGN_FONTS[design.font] || DESIGN_FONTS.display;
  const pad = Math.round(format.width * 0.09);
  const align = design.align === "center" ? "center" : "left";

  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      style={{
        width: format.width,
        height: format.height,
        background: theme.background,
        fontFamily: font,
      }}
    >
      {design.background_url ? (
        <img
          src={design.background_url}
          alt=""
          crossOrigin="anonymous"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}

      {design.scrim > 0 && (
        <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${design.scrim})` }} />
      )}

      <div className="relative flex h-full flex-col justify-between" style={{ padding: pad }}>
        <div style={{ textAlign: align }}>
          <p
            style={{
              color: theme.ink,
              fontSize: format.width * 0.095 * design.scale,
              lineHeight: 1.06,
              fontWeight: 700,
              letterSpacing: `${design.tracking}em`,
              textTransform: design.uppercase ? "uppercase" : "none",
              margin: 0,
            }}
          >
            {design.headline || "Your title"}
          </p>

          {design.subhead ? (
            <p
              style={{
                color: theme.sub,
                fontSize: format.width * 0.034 * design.scale,
                lineHeight: 1.45,
                margin: `${Math.round(format.width * 0.035)}px 0 0`,
              }}
            >
              {design.subhead}
            </p>
          ) : null}
        </div>

        <div style={{ textAlign: align }}>
          <span
            style={{
              display: "block",
              height: 2,
              width: Math.round(format.width * 0.16),
              background: theme.rule,
              marginLeft: align === "center" ? "auto" : 0,
              marginRight: align === "center" ? "auto" : 0,
            }}
          />
          {design.author ? (
            <p
              style={{
                color: theme.sub,
                fontSize: format.width * 0.028,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                margin: "10px 0 0",
              }}
            >
              {design.author}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
});

export default DesignCanvas;