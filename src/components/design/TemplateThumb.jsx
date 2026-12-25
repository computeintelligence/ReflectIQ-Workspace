import { DESIGN_FONTS } from "@/lib/design-presets";
import { cn } from "@/lib/utils";

// A miniature of a template: the theme's background, title colour and rule, so
// the gallery reads like a set of designs rather than a row of swatches.
export default function TemplateThumb({ theme, className, style }) {
  return (
    <div
      className={cn("flex flex-col justify-between overflow-hidden rounded-lg p-2", className)}
      style={{ background: theme.background, ...style }}
    >
      <p
        style={{ color: theme.ink, fontFamily: DESIGN_FONTS.display }}
        className="text-[10px] font-bold uppercase leading-tight tracking-[0.06em]"
      >
        Your title
      </p>
      <span style={{ background: theme.rule }} className="h-0.5 w-6 rounded-full" />
    </div>
  );
}