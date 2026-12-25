import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { colorOf } from "@/lib/deck/themes";
import { cn } from "@/lib/utils";

// The presentation ribbon's own controls. Pressing one never takes the caret
// out of the slide, so a word can stay selected while it is being formatted.
const hold = (event) => event.preventDefault();
const PANEL = "w-auto rounded-lg border border-[#dcdcdc] bg-white p-1.5 text-[#262626] shadow-[0_10px_34px_rgba(0,0,0,0.2)]";
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#2b66d4]";

export const Sep = () => <span className="mx-1 h-[52px] w-px shrink-0 self-center bg-[#e2e2e2]" aria-hidden="true" />;
export const Col = ({ children, className }) => <div className={cn("flex h-[60px] shrink-0 flex-col justify-between self-center py-0.5", className)}>{children}</div>;
export const Row = ({ children, className }) => <div className={cn("flex items-center gap-0.5", className)}>{children}</div>;

export function Pop({ trigger, children, className, align = "start", side = "bottom" }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild onMouseDown={hold}>{trigger}</PopoverTrigger>
      <PopoverContent align={align} side={side} sideOffset={4} collisionPadding={8} onOpenAutoFocus={hold} onCloseAutoFocus={hold} className={cn(PANEL, "max-h-[72vh] overflow-y-auto", className)}>
        {typeof children === "function" ? children(() => setOpen(false)) : children}
      </PopoverContent>
    </Popover>
  );
}

const bigClass = (active) =>
  cn("flex h-[66px] min-w-[46px] shrink-0 flex-col items-center justify-start gap-1 self-center rounded-md px-1.5 pt-1.5 text-[12px] leading-[13px] text-[#333] transition-colors hover:bg-[#ececec] disabled:pointer-events-none disabled:text-[#b3b3b3] data-[state=open]:bg-[#e2e2e2]", FOCUS, active && "bg-[#dcdcdc]");

function BigBody({ icon: Icon, art, label, caret }) {
  const words = label.split("|");
  return (
    <>
      <span className="flex h-[22px] items-center justify-center">{art || <Icon className="h-[21px] w-[21px]" strokeWidth={1.35} aria-hidden="true" />}</span>
      <span className="whitespace-nowrap text-center">
        {words[0]}
        {words[1] && <br />}
        {words[1]}
        {caret && words[1] && <ChevronDown className="ml-0.5 inline h-2.5 w-2.5" aria-hidden="true" />}
      </span>
      {caret && !words[1] && <ChevronDown className="-mt-0.5 h-2.5 w-2.5" aria-hidden="true" />}
    </>
  );
}

const plain = (label) => label.replace("|", " ");

export function Big({ icon, art, label, active, ...rest }) {
  return (
    <button type="button" onMouseDown={hold} aria-label={plain(label)} aria-pressed={active} title={plain(label)} className={bigClass(active)} {...rest}>
      <BigBody icon={icon} art={art} label={label} />
    </button>
  );
}

export function BigMenu({ icon, art, label, children, disabled, className, active }) {
  return (
    <Pop className={className} trigger={<button type="button" disabled={disabled} aria-label={plain(label)} title={plain(label)} className={bigClass(active)}><BigBody icon={icon} art={art} label={label} caret /></button>}>
      {children}
    </Pop>
  );
}

export const miniClass = (active, extra) =>
  cn("flex h-[26px] min-w-[26px] shrink-0 items-center justify-center gap-0.5 rounded px-1 text-[12px] text-[#333] transition-colors hover:bg-[#ececec] disabled:pointer-events-none disabled:text-[#bdbdbd] data-[state=open]:bg-[#e2e2e2]", FOCUS, active && "bg-[#d9d9d9]", extra);

export function Mini({ icon: Icon, label, active, className, children, ...rest }) {
  return (
    <button type="button" onMouseDown={hold} aria-label={label} title={label} aria-pressed={active} className={miniClass(active, className)} {...rest}>
      {Icon && <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function MiniMenu({ icon: Icon, label, children, disabled, className, art, text }) {
  return (
    <Pop className={className} trigger={
      <button type="button" disabled={disabled} aria-label={label} title={label} className={miniClass()}>
        {art || (Icon && <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />)}
        {text && <span className="px-0.5">{text}</span>}
        <ChevronDown className="h-2.5 w-2.5" aria-hidden="true" />
      </button>
    }>
      {children}
    </Pop>
  );
}

export function Item({ icon: Icon, children, active, hint, ...rest }) {
  return (
    <button type="button" onMouseDown={hold} className={cn("flex w-full min-w-[170px] items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px] hover:bg-[#efefef] disabled:pointer-events-none disabled:text-[#b3b3b3]", FOCUS, active && "bg-[#e6edfb]")} {...rest}>
      {Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />}
      <span className="min-w-0 flex-1">{children}</span>
      {hint && <span className="text-[11px] text-[#767676]">{hint}</span>}
      {active && <Check className="h-3.5 w-3.5 text-[#2b66d4]" aria-hidden="true" />}
    </button>
  );
}

export const Caption = ({ children }) => <p className="px-2 pb-1 pt-1.5 text-[12px] font-semibold text-[#333]">{children}</p>;

export function Tick({ label, checked, onChange, disabled }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} disabled={disabled} onMouseDown={hold} onClick={() => onChange(!checked)} className={cn("flex h-[26px] shrink-0 items-center gap-2 whitespace-nowrap rounded px-1 text-[12px] text-[#333] disabled:text-[#b3b3b3]", FOCUS)}>
      <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border", disabled ? "border-[#cfcfcf]" : "border-[#444]")}>{checked && <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />}</span>
      {label}
    </button>
  );
}

export function Num({ label, value, onChange, min = 0, max = 1000, step = 1, unit = "", disabled, className }) {
  const [draft, setDraft] = useState(null);
  const set = (next) => { const number = Number(next); if (next !== "" && Number.isFinite(number)) onChange(Math.round(Math.max(min, Math.min(max, number)) * 100) / 100); };
  const shown = draft ?? `${Math.round((Number(value) || 0) * 100) / 100}${unit ? ` ${unit}` : ""}`;
  return (
    <span className={cn("flex h-[26px] w-[62px] shrink-0 items-center rounded border border-[#d4d4d4] bg-white text-[12px]", disabled && "opacity-45", className)}>
      <input
        aria-label={label}
        inputMode="decimal"
        disabled={disabled}
        value={shown}
        onFocus={(event) => { setDraft(String(Math.round((Number(value) || 0) * 100) / 100)); const input = event.target; requestAnimationFrame(() => input.select()); }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => { if (draft !== null && Number(draft) !== Number(value)) set(draft.trim()); setDraft(null); }}
        onKeyDown={(event) => { event.stopPropagation(); if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); const next = (Number(draft) || 0) + (event.key === "ArrowUp" ? step : -step); setDraft(String(Math.round(next * 100) / 100)); set(next); } }}
        className="h-full w-full min-w-0 bg-transparent pl-1.5 outline-none"
      />
      <span className="flex h-full flex-col justify-center pr-0.5">
        {[[ChevronUp, step, "Increase"], [ChevronDown, -step, "Decrease"]].map(([Icon, by, word]) => (
          <button key={word} type="button" tabIndex={-1} disabled={disabled} aria-label={`${word} ${label.toLowerCase()}`} onMouseDown={hold} onClick={() => set((Number(value) || 0) + by)} className="flex h-[11px] w-3.5 items-center justify-center rounded-sm text-[#555] hover:bg-[#e6e6e6]">
            <Icon className="h-2.5 w-2.5" aria-hidden="true" />
          </button>
        ))}
      </span>
    </span>
  );
}

const STANDARD = ["#000000", "#404040", "#7f7f7f", "#bfbfbf", "#ffffff", "#c00000", "#ff0000", "#ffc000", "#ffff00", "#92d050", "#00b050", "#00b0f0", "#0070c0", "#002060", "#7030a0", "#ec4899"];

export function Swatches({ value, theme, onPick, none }) {
  const tokens = ["paper", "ink", "a1", "a2", "a3", "a4", "a5", "a6"];
  const chip = (token) => (
    <button key={token} type="button" onMouseDown={hold} onClick={() => onPick(token)} aria-label={`Colour ${token}`} className={cn("h-6 w-6 rounded border border-black/15 hover:scale-110", FOCUS, value === token && "ring-2 ring-[#2b66d4] ring-offset-1")} style={{ background: theme ? colorOf(token, theme) : token }} />
  );
  return (
    <div className="w-[232px] p-1">
      {none && <Item onClick={() => onPick("none")} active={!value || value === "none"}>{none}</Item>}
      {theme && (<><Caption>Theme colours</Caption><div className="flex gap-1 px-1">{tokens.map(chip)}</div></>)}
      <Caption>Standard colours</Caption>
      <div className="grid grid-cols-8 gap-1 px-1">{STANDARD.map(chip)}</div>
      <label className="mt-2 flex items-center gap-2 px-1 text-[12px]">
        <input type="color" aria-label="Custom colour" value={/^#[0-9a-f]{6}$/i.test(value || "") ? value : "#4472c4"} onChange={(event) => onPick(event.target.value)} className="h-7 w-10 cursor-pointer rounded border border-[#d4d4d4] bg-white p-0.5" />
        Custom colour
      </label>
    </div>
  );
}

export const field = "h-8 w-full rounded-md border border-[#d4d4d4] bg-white px-2 text-[13px] text-[#262626] outline-none focus:border-[#2b66d4]";
export const solid = "inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#b5533c] px-3 text-[13px] font-medium text-white hover:bg-[#9f4632] disabled:opacity-50";
export const ghost = "inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#d4d4d4] bg-white px-3 text-[13px] font-medium text-[#262626] hover:bg-[#f3f3f3] disabled:opacity-50";
