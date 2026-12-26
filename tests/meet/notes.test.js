import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTES_LANGUAGES, TRANSCRIPT_LANGUAGES, languageLabel } from "../../src/lib/meet.js";
import { buildNotes, notesFileName, notesMarkdown, notesText, parseNotes, searchNotes } from "../../src/lib/meet-notes.js";
import { notesPdf } from "../../src/lib/notes-pdf.js";
import { fitsStandardFont, isRightToLeft, wrapText } from "../../src/lib/text-wrap.js";

const data = {
  roomId: "abc-defg-hij",
  title: "3 March 2025, 10:00",
  language: "en",
  startedAt: "2025-03-03T09:00:00.000Z",
  endedAt: "2025-03-03T09:32:00.000Z",
  timeZone: "Africa/Lagos",
  lines: [
    { at: "2025-03-03T09:01:00.000Z", author: "Ada *Obi*", text: "Good morning\neveryone", original: "Bonjour à tous" },
    { at: "2025-03-03T09:02:00.000Z", author: "Tẹ́mi", text: "**Yes** — of course > now", original: "" },
    { at: "2025-03-03T09:03:00.000Z", author: "", text: "صباح الخير", original: "صباح الخير" },
  ],
};

test("saved notes read back as they were, in local time", () => {
  const notes = parseNotes(notesMarkdown(data));
  assert.deepEqual(notes, buildNotes(data));
  assert.equal(notes.lines[0].time, "10:01");
  assert.equal(notes.lines[0].original, "Bonjour à tous");
  assert.equal(notes.lines[2].original, "");
  assert.deepEqual(notes.participants, ["Ada Obi", "Tẹ́mi"]);
  assert.equal(notes.minutes, 32);
});

test("files saved before this format still open", () => {
  const notes = parseNotes(
    "# Meeting notes — 1 May 2025, 09:30\n\nRoom abc-defg-hij · 12 min · language: English · transcribed live by ReflectIQ AI\n\n**09:30 · Ada** — Hello.\n\n**09:31** — Hi there.\n"
  );
  assert.equal(notes.title, "1 May 2025, 09:30");
  assert.equal(notes.room, "abc-defg-hij");
  assert.equal(notes.minutes, 12);
  assert.equal(notes.zone, "UTC");
  assert.deepEqual(notes.participants, ["Ada"]);
  assert.deepEqual(notes.lines, [
    { time: "09:30", author: "Ada", text: "Hello.", original: "" },
    { time: "09:31", author: "", text: "Hi there.", original: "" },
  ]);
});

test("text, search and file names", () => {
  const notes = buildNotes({ ...data, timeZone: "Not/AZone" });
  assert.equal(notes.zone, "UTC");
  assert.match(notesText(notes), /\[09:01\] Ada Obi: Good morning everyone\n {4}Original: Bonjour à tous/);
  assert.equal(searchNotes(notes, "bonjour").length, 1);
  assert.equal(notesFileName(notes, "pdf"), "Meeting notes 3 March 2025, 10-00.pdf");
});

test("languages the model cannot hear are only offered for writing", () => {
  const spoken = TRANSCRIPT_LANGUAGES.map((item) => item.code);
  const written = NOTES_LANGUAGES.map((item) => item.code);
  assert.equal(spoken.length, 101);
  assert.equal(new Set(spoken).size, spoken.length);
  for (const code of ["ig", "zu", "xh"]) assert.ok(!spoken.includes(code) && written.includes(code));
  assert.equal(languageLabel("yo"), "Yoruba");
  assert.equal(languageLabel(""), "Auto-detect");
});

test("wrapping never loses a letter or overflows", () => {
  const measure = (part) => [...part].length;
  for (const text of [
    "Good morning everyone, we need to finish",
    "https://example.com/a/very/long/address/that/does/not/fit",
    "大家早上好,我们需要在星期五之前完成预算报告。",
    "ทุกคนสวัสดีตอนเช้าเราต้องทำรายงาน",
    "सभी को सुप्रभात हमें रिपोर्ट पूरी करनी है",
  ]) {
    const rows = wrapText(text, 12, measure);
    assert.equal(rows.join("").replace(/\s/g, ""), text.replace(/\s/g, ""));
    assert.ok(rows.every((row) => measure(row) <= 12), rows.join("|"));
  }
});

test("each script is drawn the right way", () => {
  assert.ok(fitsStandardFont("Déjà vu “quoted” … €5"));
  assert.ok(!fitsStandardFont("Ẹ káàárọ̀"));
  assert.ok(isRightToLeft("10. صباح الخير"));
  assert.ok(!isRightToLeft("Good صباح"));
});

test("a long meeting becomes a PDF of several pages", async () => {
  const line = { time: "10:00", author: "Ada", text: "We need to finish the budget report. ".repeat(12), original: "" };
  const doc = await notesPdf({ ...buildNotes(data), participants: ["Ada"], lines: Array(60).fill(line) });
  assert.ok(doc.getNumberOfPages() > 4);
});
