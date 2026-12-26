import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// The document editor's ribbon follows the reference design: a white panel under
// the tab strip, every command an icon with its name beneath it, groups split by
// a hairline and captioned along the bottom edge.
export const RIBBON = {
  ink: "#404040",
  muted: "#6B6B6B",
  line: "#D8D8D8",
  hover: "#EDEDED",
  active: "#E1F0FF",
  accent: "#3572B0",
};

const BUTTON_BASE =
  "flex shrink-0 touch-manipulation items-center justify-center rounded-md text-[#3B4252] outline-none transition-colors hover:bg-[#F1F3F7] focus-visible:ring-2 focus-visible:ring-[#2F5FB8]/40 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

const VARIANTS = {
  large: "h-[52px] min-w-[50px] max-w-[86px] flex-col gap-1 px-1 pt-1 text-[10.5px] leading-none",
  small: "h-6 gap-1 px-1.5 text-[11px] leading-none",
  icon: "h-6 w-6",
};

// A command's name sits under its icon and never spills past the button: a long
// one wraps onto a second line inside the button instead of running over the
// command beside it, which is what made the ribbon collide at narrow widths.
const LABEL = "flex min-w-0 items-center justify-center gap-0.5 text-center";
const LABEL_TEXT = "min-w-0 break-words leading-[1.15]";

export function RibbonButton({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
  caret,
  variant = "large",
  className,
  title,
  children,
}) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title || label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : Boolean(active)}
      className={cn(
        BUTTON_BASE,
        VARIANTS[variant],
        active && "bg-[#EAF0FB] text-[#264E9B] hover:bg-[#EAF0FB]",
        className
      )}
    >
      {Icon ? <Icon className={variant === "large" ? "h-[20px] w-[20px]" : "h-[14px] w-[14px]"} aria-hidden="true" /> : null}
      {children}
      {label && variant !== "icon" ? (
        <span className={cn(LABEL, variant === "small" && "whitespace-nowrap")}>
          <span className={cn(variant === "large" && LABEL_TEXT)}>{label}</span>
          {caret ? <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" /> : null}
        </span>
      ) : null}
    </button>
  );
}

// A ribbon command that opens a panel — the galleries and pickers hang off these.
export function RibbonMenu({
  icon: Icon,
  label,
  children,
  variant = "large",
  active,
  disabled,
  panelClassName,
  align = "start",
  title,
  caret = true,
  className,
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          title={title || label}
          aria-label={label}
          className={cn(
            BUTTON_BASE,
            VARIANTS[variant],
            active && "bg-[#EAF0FB] text-[#264E9B] hover:bg-[#EAF0FB]",
            className
          )}
        >
          {Icon ? (
            <Icon className={variant === "large" ? "h-[20px] w-[20px]" : "h-[14px] w-[14px]"} aria-hidden="true" />
          ) : null}
          {label && variant !== "icon" ? (
            <span className={cn(LABEL, variant === "small" && "whitespace-nowrap")}>
              <span className={cn(variant === "large" && LABEL_TEXT)}>{label}</span>
              {caret ? <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" /> : null}
            </span>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        sideOffset={2}
        className={cn(
          "rounded-xl border border-[#E1E4EA] bg-white p-0 text-[#1F2430] shadow-[0_16px_40px_rgba(16,24,40,0.18)]",
          panelClassName
        )}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// One group of commands, captioned along the bottom like the reference.
export function RibbonGroup({ label, children, className }) {
  return (
    <div className={cn("flex min-h-[94px] shrink-0 flex-col border-r border-[#EAECF0] px-1.5 pt-1.5 last:border-r-0", className)}>
      <div className="flex min-w-0 flex-1 flex-nowrap items-start gap-0.5">{children}</div>
      {label ? (
        <div className="pb-[3px] pt-1 text-center text-[10px] font-medium leading-none tracking-wide text-[#8A90A0]">{label}</div>
      ) : null}
    </div>
  );
}

// A column of small commands, the shape the clipboard group uses.
export function RibbonStack({ children }) {
  return <div className="flex flex-col justify-center gap-[1px]">{children}</div>;
}

// One line of commands inside a group, so the ribbon keeps the reference's rows
// instead of wrapping its buttons wherever the width runs out.
export function RibbonRow({ children, className }) {
  return <div className={cn("flex items-center gap-[1px]", className)}>{children}</div>;
}

// The font and size pickers, drawn as the flat selects the reference uses.
export function RibbonSelect({ value, onChange, options, className, label }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "h-6 rounded-[2px] border border-[#C9C9C9] bg-white px-1 text-[11px] text-[#333] outline-none focus:border-[#3572B0]",
        className
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function RibbonNumber({ value, onChange, label, className }) {
  return (
    <label className="flex flex-col items-center gap-0.5 text-[10px] text-[#6B6B6B]">
      <input
        type="number"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={cn(
          "h-6 w-[52px] rounded-[2px] border border-[#C9C9C9] bg-white px-1 text-center text-[11px] text-[#333] outline-none focus:border-[#3572B0]",
          className
        )}
      />
      <span className="whitespace-nowrap leading-none">{label}</span>
    </label>
  );
}

// The heading of a gallery panel.
export function RibbonPanelTitle({ children, className }) {
  return (
    <p className={cn("px-2.5 pb-1 pt-2 text-[11px] font-semibold text-[#333]", className)}>{children}</p>
  );
}

// One row of a panel: the name, an optional note on the right, and a tick when
// it is the value in force.
export function RibbonPanelRow({ children, note, checked, onSelect, className }) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className={cn(
        "flex w-full items-center gap-2 px-2.5 py-[5px] text-left text-[12px] text-[#333] outline-none transition-colors hover:bg-[#F0F0F0]",
        className
      )}
    >
      <span className="flex w-3.5 shrink-0 justify-center">
        {checked ? <span className="text-[11px] font-semibold text-[#3572B0]">✓</span> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {note ? <span className="shrink-0 text-[11px] text-[#8A8A8A]">{note}</span> : null}
    </DropdownMenuItem>
  );
}

// Colour swatches with a free choice at the end. The free choice is applied when
// the picker closes, so the page keeps its selection while someone browses.
const COLOURS = ["#000000", "#1F2430", "#6B7280", "#C0392B", "#D92D20", "#ED7D31", "#F59E0B", "#2E9E6B", "#0F766E", "#0EA5E9", "#2B66D4", "#1E3A8A", "#6D4AFF", "#9333EA", "#EC4899", "#FFFFFF"];
export const HIGHLIGHTS = ["#FFF3A3", "#C9F7D0", "#CFE8FF", "#FFD6E7", "#EADCFB", "#FDE2C8", "#A7F3D0", "#E5E7EB"];

export function RibbonSwatches({ colours = COLOURS, onPick, none }) {
  const custom = useRef(null);
  useEffect(() => {
    const input = custom.current;
    const pick = () => onPick(input.value);
    input?.addEventListener("change", pick);
    return () => input?.removeEventListener("change", pick);
  });
  return (
    <div className="w-[204px] p-2">
      <div className="grid grid-cols-8 gap-1">
        {colours.map((colour) => (
          <DropdownMenuItem key={colour} onSelect={() => onPick(colour)} aria-label={`Colour ${colour}`} title={colour} className="h-5 w-5 cursor-pointer rounded-[3px] border border-black/15 p-0 focus:ring-2 focus:ring-[#2F5FB8]" style={{ backgroundColor: colour }} />
        ))}
      </div>
      {none && <DropdownMenuItem onSelect={() => onPick(null)} className="mt-1.5 px-1 py-1 text-[12px]">{none}</DropdownMenuItem>}
      <label className="mt-1 flex items-center gap-2 px-1 py-1 text-[12px]">
        <input ref={custom} type="color" defaultValue="#2b66d4" aria-label="Custom colour" className="h-6 w-8 cursor-pointer" />
        Custom colour
      </label>
    </div>
  );
}

// The plain rows most menus are made of.
export const menuItem = (label, onSelect, extra = {}) => (
  <DropdownMenuItem key={label} onSelect={onSelect} className="rounded-none px-3 py-[5px] text-[12px] text-[#333] focus:bg-[#F0F0F0]" {...extra}>
    {label}
  </DropdownMenuItem>
);
