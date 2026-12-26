// The window every signed-out screen sits in: one white page on a pane of
// frosted glass, centred on the workspace's own backdrop.
export function AuthWindow({ footer, children }) {
  return (
    <div className="shell-backdrop flex min-h-[100svh] items-center justify-center px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-ink sm:px-6">
      <div className="shell-window w-full max-w-[500px] rounded-[32px] p-2.5 sm:p-3.5">
        <div className="shell-page rounded-[24px] px-5 py-8 sm:px-10 sm:py-10">
          {children}
          {footer && <p className="mt-6 text-center text-sm text-ink-muted">{footer}</p>}
        </div>
      </div>
    </div>
  );
}

// The heading and card content shared by the sign-in, register and password pages.
export function AuthLayout({ icon: Icon, lead, title, subtitle, footer, children }) {
  return (
    <AuthWindow footer={footer}>
      <div className="mb-7 text-center">
        <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-surface text-ink shadow-soft ring-1 ring-line/60">
          <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.02em] text-ink">
          {lead && <span className="text-ink-muted">{lead} </span>}
          {title}
        </h1>
        {subtitle && <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
      </div>
      {children}
    </AuthWindow>
  );
}
