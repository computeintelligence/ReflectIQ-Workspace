import { backend } from "@/api/backend";

export const GENRES = [
  { value: "novel", label: "Novel" },
  { value: "memoir", label: "Memoir" },
  { value: "business", label: "Business" },
  { value: "workbook", label: "Workbook" },
  { value: "children", label: "Children's" },
  { value: "other", label: "Other" },
];

export const BOOK_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "writing", label: "Writing" },
  { value: "editing", label: "Editing" },
  { value: "complete", label: "Complete" },
];

export function genreLabel(value) {
  return GENRES.find((genre) => genre.value === value)?.label || "Other";
}

export function statusLabel(value) {
  return BOOK_STATUSES.find((status) => status.value === value)?.label || "Draft";
}

export function nextStepFor(book) {
  if (book.status === "complete") {
    return {
      title: "Export the finished book",
      detail: "Open the page layout to set the page size, then print or save a PDF.",
    };
  }
  if (book.status === "editing") {
    return {
      title: "Plan a proofread pass",
      detail: "Run the writing tools in the composer to catch the last fixes.",
    };
  }
  if (book.status === "writing") {
    return {
      title: "Keep the chapter moving",
      detail: "Open the composer and keep going — every change saves as you type.",
    };
  }
  return {
    title: "Write the first chapter",
    detail: "The composer is ready. Start with one chapter and let it grow.",
  };
}

export function relativeTime(iso) {
  if (!iso) return "Not opened yet";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "Not opened yet";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatBytes(bytes) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 && unit > 0 ? 1 : 0)} ${units[unit]}`;
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function firstName(user) {
  const name = user?.full_name?.trim();
  if (name) return name.split(/\s+/)[0];
  return user?.email?.split("@")[0] || "author";
}

export async function createBook({ title, genre = "novel", status = "draft", notes = "" }) {
  const now = new Date().toISOString();
  const book = await backend.entities.Book.create({
    title,
    genre,
    status,
    progress: 0,
    word_count: 0,
    notes,
    last_opened_at: now,
  });
  await backend.entities.Notification.create({
    message: `“${title}” is now in your library.`,
    type: "success",
    read: false,
    link: `/books/${book.id}`,
  });
  return book;
}

export const SAMPLE_BOOKS = [
  {
    title: "The Lighthouse Year",
    genre: "novel",
    status: "writing",
    progress: 42,
    word_count: 18400,
    cover_theme: "midnight",
    cover_author: "A. Author",
    notes: "Outline approved. Chapter four is in progress.",
  },
  {
    title: "Small Studio, Big Work",
    genre: "business",
    status: "editing",
    progress: 76,
    word_count: 31200,
    cover_theme: "paper",
    cover_author: "A. Author",
    notes: "Second edit pass done. Proofread next.",
  },
  {
    title: "Letters to My Daughter",
    genre: "memoir",
    status: "draft",
    progress: 12,
    word_count: 5200,
    cover_theme: "botanical",
    cover_author: "A. Author",
    notes: "Only the opening letter is drafted.",
  },
];

export async function addSampleBooks() {
  const now = new Date().toISOString();
  const books = await backend.entities.Book.bulkCreate(
    SAMPLE_BOOKS.map((book) => ({ ...book, is_sample: true, last_opened_at: now }))
  );
  await backend.entities.Notification.create({
    message: "Three sample books were added so you can explore the workspace.",
    type: "info",
    read: false,
    link: "/books",
  });
  return books;
}