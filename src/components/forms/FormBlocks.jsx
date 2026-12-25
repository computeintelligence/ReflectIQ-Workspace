import { cn } from "@/lib/utils";

// The variables every form control reads, set once around the whole form.
export function lookStyle(look) {
  return {
    "--form-accent": look.accent.value,
    "--form-soft": look.accent.soft,
    "--form-radius": `${look.radius}px`,
    fontFamily: look.font,
  };
}

// Only a web address becomes a link: text typed by an author never runs.
function Linked({ text }) {
  return String(text || "").split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
    index % 2 ? (
      <a key={index} href={part} target="_blank" rel="noreferrer noopener" className="font-medium text-[var(--form-accent)] underline underline-offset-2">{part}</a>
    ) : (
      part
    )
  );
}

export function FormHeader({ look, title, description }) {
  return (
    <header className="overflow-hidden border border-line bg-surface shadow-soft" style={{ borderRadius: "var(--form-radius)" }}>
      {look.cover ? (
        <img src={look.cover} alt="" className="h-40 w-full object-cover sm:h-52" />
      ) : (
        <div className="h-2" style={{ backgroundColor: look.accent.value }} aria-hidden="true" />
      )}
      <div className="px-5 py-6 sm:px-7">
        {look.logo && <img src={look.logo} alt="" className={cn("mb-4 h-14 max-w-[180px] object-contain object-left", look.cover && "-mt-14 h-16 rounded-xl border-4 border-white bg-white shadow-soft")} />}
        <h1 className="text-balance break-words text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">{title || "Untitled form"}</h1>
        {description && <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-ink-muted"><Linked text={description} /></p>}
      </div>
    </header>
  );
}

// A part of the form nobody answers: a heading, a note, a picture, a line.
export function LayoutBlock({ component }) {
  if (component.type === "divider") return <hr className="my-2 border-line" />;
  if (component.type === "image") {
    if (!component.image) return null;
    return (
      <figure>
        <img src={component.image} alt={component.label || ""} className="mx-auto max-h-[420px] w-full object-contain" style={{ borderRadius: "var(--form-radius)" }} />
        {component.label && <figcaption className="mt-2 text-center text-[12.5px] text-ink-muted">{component.label}</figcaption>}
      </figure>
    );
  }
  if (component.type === "content") {
    return <p className="whitespace-pre-wrap px-1 text-[14px] leading-relaxed text-ink"><Linked text={component.label} /></p>;
  }
  return (
    <div className="px-1 pt-3">
      <h2 className="text-[19px] font-bold tracking-tight text-ink">{component.label}</h2>
      {component.description && <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-muted"><Linked text={component.description} /></p>}
    </div>
  );
}
