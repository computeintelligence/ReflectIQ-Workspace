export default function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="rounded-[24px] border border-line bg-gradient-to-b from-brand-violet/[0.07] via-surface to-surface p-7 text-center shadow-soft sm:p-10">
      {Icon && (
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-violet/10">
          <Icon className="h-6 w-6 text-brand-violet" aria-hidden="true" />
        </span>
      )}
      <h3 className="mt-4 text-base font-semibold text-ink sm:text-lg">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>
      )}
      {children && <div className="mt-5 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">{children}</div>}
    </div>
  );
}