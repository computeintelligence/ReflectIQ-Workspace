// Meeting notes as data and as the Markdown file kept in Storage. Pure, so the
// server writes with it, the viewer reads with it and the tests check both.
import { NOTES_LANGUAGES, languageLabel } from "./meet.js";

export const NOTES_FOLDER = "Meeting notes";

export const isNotesFile = (file) => file?.folder === NOTES_FOLDER && Boolean(file?.file_uri);

const oneLine = (value) => String(value || "").replace(/\s+/g, " ").trim();
const cleanName = (value) => oneLine(value).replace(/\*/g, "");

function safeZone(zone) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return zone || "UTC";
  } catch {
    return "UTC";
  }
}

function clock(iso, timeZone) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
}

// The transcriber's own data in the shape the viewer and the PDF read.
export function buildNotes(data) {
  const zone = safeZone(data.timeZone);
  const span = new Date(data.endedAt).getTime() - new Date(data.startedAt).getTime();
  const lines = data.lines.map((line) => {
    const text = oneLine(line.text);
    const original = oneLine(line.original);
    return {
      time: clock(line.at, zone),
      author: cleanName(line.author),
      text,
      original: original === text ? "" : original,
    };
  });
  return {
    title: oneLine(data.title || data.roomId),
    room: oneLine(data.roomId),
    minutes: Math.max(1, Math.round(span / 60000) || 1),
    language: data.language ? languageLabel(data.language) : NOTES_LANGUAGES[0].label,
    zone,
    participants: [...new Set(lines.map((line) => line.author).filter(Boolean))],
    lines: lines.filter((line) => line.text),
  };
}

export function notesMarkdown(data) {
  const notes = buildNotes(data);
  const head = [
    `# Meeting notes — ${notes.title}`,
    `Room ${notes.room} · ${notes.minutes} min · language: ${notes.language} · transcribed live by ReflectIQ AI`,
    `Times: ${notes.zone}`,
  ];
  if (notes.participants.length) head.push(`Participants: ${notes.participants.join("; ")}`);
  const body = notes.lines.map((line) => {
    const said = `**${line.time}${line.author ? ` · ${line.author}` : ""}** — ${line.text}`;
    return line.original ? `${said}\n\n> Original: ${line.original}` : said;
  });
  return `${[...head, ...body].join("\n\n")}\n`;
}

// Reads a saved file back. Files from before time zones were kept hold UTC times.
export function parseNotes(markdown) {
  const notes = { title: "", room: "", minutes: 0, language: "", zone: "UTC", participants: [], lines: [] };
  for (const raw of String(markdown || "").split(/\r?\n/)) {
    const row = raw.trim();
    if (!row) continue;
    const last = notes.lines[notes.lines.length - 1];
    const said = /^\*\*(\d{1,2}:\d{2})?(?: · (.*?))?\*\* — (.*)$/.exec(row);
    if (said) {
      notes.lines.push({ time: said[1] || "", author: said[2] || "", text: said[3], original: "" });
    } else if (last) {
      // Anything unexpected still belongs to the notes: never lose it.
      if (row.startsWith("> Original: ")) last.original = row.slice(12);
      else last.text += ` ${row}`;
    } else if (row.startsWith("# ")) {
      notes.title = row.slice(2).replace(/^Meeting notes — /, "");
    } else if (row.startsWith("Room ")) {
      notes.room = /^Room (.*?) · /.exec(row)?.[1] || "";
      notes.minutes = Number(/ · (\d+) min/.exec(row)?.[1]) || 0;
      notes.language = / · language: (.*?) · /.exec(row)?.[1] || "";
    } else if (row.startsWith("Times: ")) {
      notes.zone = row.slice(7);
    } else if (row.startsWith("Participants: ")) {
      notes.participants = row.slice(14).split("; ").filter(Boolean);
    }
  }
  if (!notes.participants.length) {
    notes.participants = [...new Set(notes.lines.map((line) => line.author).filter(Boolean))];
  }
  return notes;
}

// One quiet line under the title: room, length, language and whose clock.
export function notesSummary(notes) {
  return [
    notes.room && `Room ${notes.room}`,
    notes.minutes && `${notes.minutes} min`,
    notes.language && `Language: ${notes.language}`,
    `Times: ${notes.zone}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function notesText(notes) {
  const head = [`Meeting notes: ${notes.title}`, notesSummary(notes)];
  if (notes.participants.length) head.push(`Participants: ${notes.participants.join(", ")}`);
  const body = notes.lines.map((line) => {
    const said = `[${line.time}] ${line.author ? `${line.author}: ` : ""}${line.text}`;
    return line.original ? `${said}\n    Original: ${line.original}` : said;
  });
  return `${head.join("\n")}\n\n${body.join("\n")}\n`;
}

export function searchNotes(notes, query) {
  const term = String(query || "").trim().toLowerCase();
  if (!term) return notes.lines;
  return notes.lines.filter((line) => `${line.author} ${line.text} ${line.original}`.toLowerCase().includes(term));
}

export function notesFileName(notes, extension) {
  const base = `Meeting notes ${notes.title}`.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 100);
  return `${base}.${extension}`;
}
