import { formatAnswer } from "@/lib/forms/form-logic";

export function submittedAt(row, withYear) {
  const date = new Date(row.created_date);
  if (Number.isNaN(date.getTime())) return "–";
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), hour: "2-digit", minute: "2-digit" });
}

// One CSV field: quoted only when it has to be, with quotes doubled the way the
// format asks. A leading = + - @ would run as a formula in a spreadsheet, so
// text that starts with one is marked as text; plain numbers are left alone.
function csvField(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadCsv(title, columns, rows, scored) {
  const lines = [
    ["Submitted", ...columns.map((column) => column.label), ...(scored ? ["Score", "Out of"] : [])],
    ...rows.map((row) => [
      submittedAt(row, true),
      ...columns.map((column) => formatAnswer(column, row.data[column.key])),
      ...(scored ? [row.meta.score ?? "", row.meta.max ?? ""] : []),
    ]),
  ];
  const text = lines.map((line) => line.map(csvField).join(",")).join("\r\n");
  // The mark at the start is what makes Excel read accents and currency signs.
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${String(title || "form").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "form"}-responses.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
