// The banner every app page opens with: its icon, title, one line and actions.
export default function PageHero({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="hero-gradient relative overflow-hidden rounded-3xl p-5 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-80 items-start gap-3.5">
          {Icon && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/85">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}

export const HERO_BUTTON =
  "h-12 rounded-xl bg-white px-5 text-sm font-bold text-[#4327b8] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] hover:bg-white/90";
