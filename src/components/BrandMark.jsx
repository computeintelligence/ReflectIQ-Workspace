import { BRAND_LOGO_URL } from "@/lib/brand";
import { cn } from "@/lib/utils";

// The ReflectIQ monogram: the supplied logo, cropped to just its mark so it
// stays legible at toolbar size.
export default function BrandMark({ size = 36, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block shrink-0 overflow-hidden rounded-[10px] bg-white ring-1 ring-line", className)}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${BRAND_LOGO_URL})`,
        backgroundSize: "138%",
        backgroundPosition: "50% 39%",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}