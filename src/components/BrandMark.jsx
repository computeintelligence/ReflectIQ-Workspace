import { cn } from "@/lib/utils";

// The ReflectIQ monogram: "R.iQ" in the brand gradient with nothing behind it,
// so it sits on any surface — no plate, no ring, no slogan.
export default function BrandMark({ size = 36, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center font-display font-semibold leading-none tracking-[-0.03em] brand-gradient-text", className)}
      style={{ fontSize: Math.round(size * 0.46), width: size, height: size }}
    >
      R.iQ
    </span>
  );
}
