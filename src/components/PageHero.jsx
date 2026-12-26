// The heading every page opens with: a quiet first word, the name in ink, one
// line about it, and the page's main actions as pills.
export default function PageHero({ lead, title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-1 pt-2 sm:pt-4">
      <div className="min-w-0 flex-1 basis-80">
        <h1 className="font-display text-[28px] font-medium leading-[1.08] tracking-[-0.02em] text-ink sm:text-[36px]">
          {lead && <span className="text-ink-muted">{lead} </span>}
          {title}
        </h1>
        {subtitle && <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-ink-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export const HERO_BUTTON = "btn-brand h-11 rounded-full px-5 text-[13.5px] font-medium";
