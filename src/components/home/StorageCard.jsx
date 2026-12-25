import { Link } from "@tanstack/react-router";

// The promo card under the activity list: a soft gradient panel with a dark
// filled button into storage.
export default function StorageCard() {
  return (
    <section
      aria-labelledby="storage-card-heading"
      className="hero-gradient rounded-3xl p-5"
    >
      <h2 id="storage-card-heading" className="font-display text-lg font-bold">
        Everything in one place
      </h2>
      <p className="mt-1 text-[12px] leading-relaxed text-white/85">
        Documents, spreadsheets, decks and uploads stay together in your workspace storage.
      </p>
      <Link
        to="/storage"
        className="mt-4 inline-flex h-9 items-center justify-center rounded-xl bg-white px-4 text-[12px] font-bold text-[#4327b8] transition-opacity hover:opacity-90"
      >
        Open storage
      </Link>
    </section>
  );
}
