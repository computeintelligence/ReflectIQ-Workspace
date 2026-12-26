// Small helpers shared by the Meet lobby and the meeting room.
import { SPOKEN_LANGUAGES, WRITTEN_ONLY } from "./meet-languages.js";

const LETTERS = "abcdefghijkmnopqrstuvwxyz";

function chunk(length) {
  let out = "";
  for (let index = 0; index < length; index += 1) {
    out += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  }
  return out;
}

// A readable room code in the shape people expect from a meeting link:
// abc-defg-hij.
export function makeRoomCode() {
  return `${chunk(3)}-${chunk(4)}-${chunk(3)}`;
}

// Anything typed or pasted becomes a room code: "https://…/meet/abc-defg-hij"
// and "ABC DEFG HIJ" both land on abc-defg-hij.
export function normaliseRoomCode(value) {
  const raw = String(value || "").trim();
  const fromUrl = raw.split("/meet/")[1] || raw;
  return fromUrl
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .slice(0, 10)
    .replace(/^(.{3})(.{1,4})?(.{1,3})?$/, (_, a, b, c) => [a, b, c].filter(Boolean).join("-"));
}

export function meetingDateLabel(date = new Date()) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// What people speak in the call. An empty code asks the model to work it out
// from the audio itself.
export const TRANSCRIPT_LANGUAGES = [{ code: "", label: "Auto-detect" }, ...SPOKEN_LANGUAGES];

// What the notes are written in. An empty code keeps the words exactly as they
// were said, with no translation.
export const NOTES_LANGUAGES = [
  { code: "", label: "As spoken" },
  ...[...SPOKEN_LANGUAGES, ...WRITTEN_ONLY].sort((a, b) => a.label.localeCompare(b.label, "en")),
];

export function languageLabel(code) {
  if (!code) return "Auto-detect";
  return NOTES_LANGUAGES.find((item) => item.code === code)?.label || "Auto-detect";
}

// The name the saved notes carry in Storage.
export function transcriptTitle(date = new Date()) {
  return `${meetingDateLabel(date)}, ${clockLabel(date.toISOString())}`;
}

export function clockLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
