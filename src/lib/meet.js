// Small helpers shared by the Meet lobby and the meeting room.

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

// The languages the meeting notes are written in. An empty code asks the model
// to work out the language from the audio itself, so any language is understood.
export const TRANSCRIPT_LANGUAGES = [
  { code: "", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "nl", label: "Dutch" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "sw", label: "Swahili" },
  { code: "yo", label: "Yoruba" },
  { code: "ig", label: "Igbo" },
  { code: "ha", label: "Hausa" },
  { code: "zu", label: "Zulu" },
  { code: "af", label: "Afrikaans" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
];

export function languageLabel(code) {
  return TRANSCRIPT_LANGUAGES.find((item) => item.code === (code || ""))?.label || "Auto-detect";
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
