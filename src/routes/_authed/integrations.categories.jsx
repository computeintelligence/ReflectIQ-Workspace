import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CATEGORY_GROUPS } from "@/lib/integration-categories";

export const Route = createFileRoute("/_authed/integrations/categories")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integration categories — ReflectIQ Workspace" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <Link
          to="/integrations"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Integrations
        </Link>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl">All categories</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
          The catalog grouped the way you look for an app. Pick a category to see every app in it, or browse the
          whole catalog instead.
        </p>
      </div>

      {CATEGORY_GROUPS.map((group) => (
        <section key={group.label} className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">{group.label}</h2>
              <p className="mt-0.5 text-xs text-ink-muted">{group.description}</p>
            </div>
            <Link
              to="/integrations/browse"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-violet hover:underline"
            >
              View all integrations
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {group.categories.map((category) => (
              <li key={category.id}>
                <Link
                  to="/integrations/browse"
                  search={{ category: category.id }}
                  className="group flex h-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 transition hover:border-brand-violet/30 hover:shadow-soft"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-ink">{category.label}</span>
                    <span className="block truncate text-[11px] text-ink-muted">{category.description}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
