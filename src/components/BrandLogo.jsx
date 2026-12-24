import BrandMark from "@/components/BrandMark";
import { cn } from "@/lib/utils";

// ReflectIQ's lockup: the mark, then the name with its gradient "IQ".
export default function BrandLogo({ className, size = 36, showWordmark = true }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark size={size} />
      {showWordmark && (
        <span className="font-display text-[17px] font-semibold leading-none tracking-tight">
          <span className="text-ink">Reflect</span>
          <span className="brand-gradient-text">IQ</span>
        </span>
      )}
    </span>
  );
}