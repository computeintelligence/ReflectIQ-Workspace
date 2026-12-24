import { cn } from "@/lib/utils";

export const COVER_THEMES = [
  {
    value: "bloom",
    label: "Bloom",
    shell: "bg-gradient-to-br from-brand-violet to-brand-pink",
    title: "text-white",
    rule: "bg-white/50",
    author: "text-white/85",
  },
  {
    value: "midnight",
    label: "Midnight",
    shell: "bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950",
    title: "text-white",
    rule: "bg-amber-300/80",
    author: "text-amber-100/80",
  },
  {
    value: "paper",
    label: "Paper",
    shell: "bg-amber-50",
    title: "text-stone-900",
    rule: "bg-stone-400/70",
    author: "text-stone-600",
  },
  {
    value: "botanical",
    label: "Botanical",
    shell: "bg-gradient-to-br from-emerald-700 via-emerald-900 to-emerald-950",
    title: "text-emerald-50",
    rule: "bg-emerald-200/70",
    author: "text-emerald-100/80",
  },
  {
    value: "sunset",
    label: "Sunset",
    shell: "bg-gradient-to-br from-orange-500 via-rose-500 to-rose-700",
    title: "text-white",
    rule: "bg-white/55",
    author: "text-white/85",
  },
  {
    value: "noir",
    label: "Noir",
    shell: "bg-slate-950",
    title: "text-white",
    rule: "bg-red-500",
    author: "text-white/70",
  },
];

const SIZES = {
  sm: {
    pad: "p-2",
    title: "text-[10px] leading-[1.3] tracking-[0.12em]",
    subtitle: "text-[7px]",
    rule: "h-px w-5",
    author: "text-[6px] tracking-[0.16em]",
  },
  md: {
    pad: "p-4",
    title: "text-lg leading-[1.2] tracking-[0.1em]",
    subtitle: "text-[10px]",
    rule: "h-[2px] w-8",
    author: "text-[9px] tracking-[0.18em]",
  },
  lg: {
    pad: "p-6",
    title: "text-[26px] leading-[1.15] tracking-[0.08em]",
    subtitle: "text-xs",
    rule: "h-[2px] w-12",
    author: "text-[11px] tracking-[0.2em]",
  },
};

export default function CoverDesign({
  theme = "bloom",
  title,
  subtitle,
  author,
  size = "md",
  withAspect = true,
  className,
}) {
  const palette = COVER_THEMES.find((item) => item.value === theme) || COVER_THEMES[0];
  const scale = SIZES[size] || SIZES.md;

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-xl ring-1 ring-inset ring-black/10",
        withAspect ? "aspect-[2/3] w-full" : "h-full w-full",
        palette.shell,
        scale.pad,
        className
      )}
    >
      <div className="min-h-0">
        <p className={cn("line-clamp-4 font-display font-bold uppercase", palette.title, scale.title)}>
          {title || "Untitled book"}
        </p>
        {subtitle && (
          <p className={cn("mt-1 line-clamp-2 opacity-85", palette.title, scale.subtitle)}>{subtitle}</p>
        )}
      </div>
      <div className="min-w-0">
        <span className={cn("block rounded-full", palette.rule, scale.rule)} />
        {author && (
          <p className={cn("mt-2 truncate font-semibold uppercase", palette.author, scale.author)}>{author}</p>
        )}
      </div>
    </div>
  );
}