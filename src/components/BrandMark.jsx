import { cn } from "@/lib/utils";

// ReflectIQ's mark: the assistant's bot, the same one the AI page greets you with.
export default function BrandMark({ size = 36, className }) {
  return (
    <img
      src="/images/robot.webp"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
