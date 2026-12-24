import { Link } from "@tanstack/react-router";

// The promo card under the activity list: a soft gradient panel with a dark
// filled button into storage.
export default function StorageCard() {
  return (
    <section
      aria-labelledby="storage-card-heading"
      className="rounded-2xl border border-line bg-gradient-to-br from-chart-1/15 via-brand-violet/10 to-chart-2/20 p-5 shadow-soft"
    >
      <h2 id="storage-card-heading" className="text-[15px] font-bold text-ink">
        Everything in one place
      </h2>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
        Documents, spreadsheets, decks and uploads stay together in your workspace storage.
      </p>
      <Link
        to="/storage"
        className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-ink px-4 text-[12px] font-semibold text-surface transition-opacity hover:opacity-90"
      >
        Open storage
      </Link>
    </section>
  );
}
