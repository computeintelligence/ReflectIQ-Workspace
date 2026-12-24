// Full-screen card shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="lavender-wash flex min-h-screen items-center justify-center bg-background px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="btn-brand mb-4 inline-flex h-14 w-14 items-center justify-center rounded-[18px]">
            <Icon className="h-7 w-7 text-white" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            <span className="brand-gradient-text">{title}</span>
          </h1>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
        </div>
        <div className="frosted rounded-[24px] p-6 shadow-soft sm:p-8">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-ink-muted">{footer}</p>}
      </div>
    </div>
  );
}