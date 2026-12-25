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

export function clockLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
