import { useEffect, useRef } from "react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

// Text the author types straight onto: it edits the header or footer they are
// looking at, so the design they picked is the one they write in.
export function EditableLine({ value, onChange, placeholder, className, style, as = "p", multiline }) {
  const ref = useRef(null);
  const Tag = as;

  // The page owns the text only while the caret is elsewhere, so typing never
  // fights a re-render.
  useEffect(() => {
    const node = ref.current;
    if (!node || document.activeElement === node) return;
    if ((node.innerText || "").replace(/\n$/, "") !== value) node.innerText = value;
  }, [value]);

  return (
    <Tag
      ref={ref}
      role="textbox"
      aria-label={placeholder}
      aria-multiline={multiline || undefined}
      tabIndex={0}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      onInput={(event) => onChange(event.currentTarget.innerText.replace(/\n$/, ""))}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.blur();
          return;
        }
        if (event.key === "Enter" && !multiline) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      className={cn(
        "cursor-text rounded outline-none transition-shadow empty:before:content-[attr(data-placeholder)] empty:before:text-ink-muted/60 hover:ring-1 hover:ring-brand-violet/30 focus-visible:ring-2 focus-visible:ring-brand-violet/50",
        className
      )}
      style={style}
    />
  );
}

// The text of a header or footer line: editable when the page hands it an
// onEdit, plain printed text everywhere else.
export function ChromeText({ value, onEdit, placeholder, as = "p", className, style, multiline }) {
  if (onEdit) {
    return (
      <EditableLine
        as={as}
        value={value}
        onChange={onEdit}
        placeholder={placeholder}
        className={cn(className, multiline && "whitespace-pre-line")}
        style={style}
        multiline={multiline}
      />
    );
  }

  const Tag = as;
  return (
    <Tag className={cn(className, multiline && "whitespace-pre-line")} style={style}>
      {value}
    </Tag>
  );
}

// A logo when one is uploaded, otherwise the initials of the name — so a
// letterhead never shows an empty box where the mark belongs.
export function ChromeLogo({ image, title, compact = false, round = false }) {
  if (image) {
    return (
      <Image
        src={image}
        alt=""
        fittingType="fit"
        className={cn("h-8 w-auto max-w-[140px] object-contain", compact && "h-3.5 max-w-[54px]")}
      />
    );
  }

  const initials =
    String(title || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "AB";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-brand-violet/10 font-semibold uppercase text-brand-violet",
        round ? "rounded-full" : "rounded",
        compact ? "h-3.5 w-3.5 text-[5px]" : "h-8 w-8 text-[11px]"
      )}
    >
      {initials}
    </span>
  );
}

// The page number, drawn small and quiet.
export function ChromeNumber({ pages = 1, compact = false, show = true }) {
  if (!show) return null;
  return (
    <span
      className={cn("shrink-0 tabular-nums text-[9px] text-ink-muted", compact && "text-[5.5px]")}
      aria-label="Page 1"
    >
      1 / {pages}
    </span>
  );
}