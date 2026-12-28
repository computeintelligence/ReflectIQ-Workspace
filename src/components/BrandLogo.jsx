import BrandMark from "@/components/BrandMark";
import { cn } from "@/lib/utils";

// ReflectIQ's lockup: the mark, then the name with its gradient "IQ" — never a
// plate behind it and never the slogan. `stacked` sets the name under the mark
// where the room is narrow.
export default function BrandLogo({ className, size = 36, showMark = true, showWordmark = true, stacked = false }) {
  return (
    <span className={cn("inline-flex items-center gap-2", stacked && "flex-col gap-1", className)}>
      {showMark && <BrandMark size={size} />}
      {showWordmark && (
        <span className={cn("font-display font-semibold leading-none tracking-tight", stacked ? "text-[10.5px]" : "text-[17px]")}>
          <span className="text-ink">Reflect</span>
          <span className="brand-gradient-text">IQ</span>
        </span>
      )}
    </span>
  );
}
