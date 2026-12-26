import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import PageHero from "@/components/PageHero";
import { CATEGORY_GROUPS } from "@/lib/integration-categories";

export const Route = createFileRoute("/_authed/integrations/categories")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integration categories — ReflectIQ Workspace" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          to="/integrations"
          className="mb-1 inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
          Integrations
        </Link>
        <PageHero
          lead="All"
          title="categories"
          subtitle="The catalog grouped the way you look for an app. Pick a category to see every app in it, or browse the whole catalog instead."
        />
      </div>

      {CATEGORY_GROUPS.map((group) => (
        <section key={group.label} className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-medium tracking-tight text-ink">{group.label}</h2>
              <p className="mt-0.5 text-xs text-ink-muted">{group.description}</p>
            </div>
            <Link
              to="/integrations/browse"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink underline-offset-4 hover:underline"
            >
              View all integrations
              <ArrowRight className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {group.categories.map((category) => (
              <li key={category.id}>
                <Link
                  to="/integrations/browse"
                  search={{ category: category.id }}
                  className="group flex h-full items-center justify-between gap-3 card-premium p-3.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-ink">{category.label}</span>
                    <span className="block truncate text-[11px] text-ink-muted">{category.description}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5"
                    strokeWidth={1.6}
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
