import { toast } from "sonner";
import { fetchPrivateFile } from "@/lib/download";
import { notesFileName, notesText, parseNotes } from "@/lib/meet-notes";

export async function loadNotes(file) {
  const blob = await fetchPrivateFile(file.file_uri);
  return parseNotes(await blob.text());
}

// Building the PDF is only loaded when somebody asks for one.
export async function downloadPdf(notes) {
  try {
    const { downloadNotesPdf } = await import("@/lib/notes-pdf");
    await downloadNotesPdf(notes);
  } catch {
    toast.error("We couldn't make that PDF.");
  }
}

export async function downloadFileAsPdf(file) {
  let notes;
  try {
    notes = await loadNotes(file);
  } catch {
    toast.error("We couldn't open those notes.");
    return;
  }
  await downloadPdf(notes);
}

export function downloadText(notes) {
  const url = URL.createObjectURL(new Blob([notesText(notes)], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = notesFileName(notes, "txt");
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyNotes(notes) {
  try {
    await navigator.clipboard.writeText(notesText(notes));
    toast.success("Notes copied");
  } catch {
    toast.error("Your browser didn't allow copying.");
  }
}
