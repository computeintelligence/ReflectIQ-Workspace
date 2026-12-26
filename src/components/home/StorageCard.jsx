import { Link } from "@tanstack/react-router";

// The card under the activity list: a softly lit panel with the way into storage.
export default function StorageCard() {
  return (
    <section aria-labelledby="storage-card-heading" className="hero-gradient rounded-3xl p-5 ring-1 ring-line/60">
      <h2 id="storage-card-heading" className="font-display text-[17px] font-medium tracking-tight text-ink">
        Everything in one place
      </h2>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-muted">
        Documents, spreadsheets, decks and uploads stay together in your workspace storage.
      </p>
      <Link
        to="/storage"
        className="btn-brand mt-4 inline-flex h-9 items-center justify-center rounded-full px-4 text-[12.5px] font-medium"
      >
        Open storage
      </Link>
    </section>
  );
}
