import { backend } from "@/api/backend";

// A document is the record the editor, its autosave and its version history
// are built on: creating one opens straight into the composer.
export async function createDocument({ title = "Untitled document" } = {}) {
  const now = new Date().toISOString();
  const document = await backend.entities.Book.create({
    title,
    status: "draft",
    progress: 0,
    word_count: 0,
    last_opened_at: now,
  });

  try {
    await backend.entities.Notification.create({
      message: `“${title}” is ready to edit.`,
      type: "success",
      read: false,
      link: `/composer/${document.id}`,
    });
  } catch {
    // A missing notification never blocks the document itself.
  }

  return document;
}
