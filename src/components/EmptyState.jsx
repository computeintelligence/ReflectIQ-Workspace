export default function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="rounded-3xl bg-surface p-7 text-center shadow-soft ring-1 ring-line/60 sm:p-10">
      {Icon && (
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-canvas text-ink">
          <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
        </span>
      )}
      <h3 className="mt-4 text-base font-medium tracking-tight text-ink sm:text-lg">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>
      )}
      {children && <div className="mt-5 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">{children}</div>}
    </div>
  );
}