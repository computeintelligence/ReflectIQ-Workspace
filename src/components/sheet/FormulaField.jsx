import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cycleDollar, helpAt } from "@/lib/sheet/typing";
import { cn } from "@/lib/utils";

// Where a value or formula is typed, both in the cell and in the bar above. It
// offers functions and names while a formula grows, and shows what the one
// under the caret expects next.
const FormulaField = forwardRef(function FormulaField({ value, caret, names, onChange, onKey, active, className, style, label, ...rest }, outer) {
  const field = useRef(null);
  const [at, setAt] = useState(0);
  const [closed, setClosed] = useState(false);
  const [place, setPlace] = useState(null);
  useImperativeHandle(outer, () => field.current);
  const help = active && !closed ? helpAt(value, Math.min(caret ?? value.length, value.length), names) : { options: [], call: null };
  const { options, call } = help;
  const spot = Math.min(at, Math.max(0, options.length - 1));
  const showing = options.length > 0 || Boolean(call);

  // The caret follows text that was changed from outside, such as a clicked cell.
  useLayoutEffect(() => {
    const el = field.current;
    if (active && document.activeElement === el && caret !== undefined && el.selectionStart !== caret && el.selectionStart === el.selectionEnd) el.setSelectionRange(caret, caret);
  }, [active, caret, value]);
  useLayoutEffect(() => {
    if (!showing || !field.current) { setPlace(null); return; }
    const box = field.current.getBoundingClientRect();
    const up = box.bottom + 260 > window.innerHeight && box.top > 260;
    setPlace({ left: Math.max(8, Math.min(box.left, window.innerWidth - 348)), ...(up ? { bottom: window.innerHeight - box.top + 4 } : { top: box.bottom + 4 }) });
  }, [showing, value]);

  const accept = (item) => {
    const word = item.isName ? item.name : `${item.name}(`;
    const text = value.slice(0, help.start) + word + value.slice(caret ?? value.length);
    setAt(0);
    onChange(text, help.start + word.length);
  };
  const keys = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (options.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) { event.preventDefault(); event.stopPropagation(); setAt((spot + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length); return; }
    if (options.length && event.key === "Tab") { event.preventDefault(); event.stopPropagation(); accept(options[spot]); return; }
    if (options.length && event.key === "Escape") { event.stopPropagation(); setClosed(true); return; }
    if (event.key === "F4") { event.preventDefault(); const next = cycleDollar(value, event.currentTarget.selectionStart); if (next) onChange(next.text, next.caret); return; }
    onKey(event);
  };

  return (
    <>
      <textarea
        ref={field}
        rows={1}
        value={value}
        aria-label={label}
        aria-autocomplete="list"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        onChange={(event) => { setAt(0); setClosed(false); onChange(event.target.value, event.target.selectionStart); }}
        onSelect={(event) => { if (active && event.target.selectionStart !== caret) onChange(event.target.value, event.target.selectionStart, true); }}
        onKeyDown={keys}
        className={cn("resize-none outline-none", className)}
        style={style}
        {...rest}
      />
      {place && showing && createPortal(
        <div className="fixed z-[70] w-[340px] max-w-[calc(100vw-16px)] overflow-hidden rounded-lg border border-[#d5dae3] bg-white text-[12px] text-[#1f2430] shadow-[0_12px_32px_rgba(16,24,40,0.2)]" style={place}>
          {options.length > 0 ? (
            <ul role="listbox" aria-label="Functions and names" className="max-h-[230px] overflow-y-auto">
              {options.map((item, i) => (
                <li key={item.name} role="option" aria-selected={i === spot} onPointerDown={(event) => { event.preventDefault(); accept(item); }} className={cn("cursor-pointer px-2.5 py-1.5", i === spot && "bg-[#e6f2ea]")}>
                  <b className="font-semibold">{item.name}</b>
                  {i === spot && <span className="block text-[11.5px] leading-snug text-[#4b5262]">{item.hint}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-2.5 py-2">
              <p className="break-words font-mono text-[11.5px]">
                {call.name}(
                {call.usage.slice(call.name.length + 1, -1).split(", ").map((arg, i, all) => (
                  <span key={i} className={cn((i === call.arg || (i === all.length - 1 && call.arg >= i)) && "rounded bg-[#e6f2ea] font-bold")}>{arg}{i < all.length - 1 ? ", " : ""}</span>
                ))}
                )
              </p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#4b5262]">{call.hint}</p>
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
});
export default FormulaField;
