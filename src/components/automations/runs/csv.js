import { howLong, runTime } from "@/components/automations/helpers";

// Text a spreadsheet would read as a formula is kept as text.
const cell = (value) => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export function runsToCsv(runs, nameOf) {
  const rows = runs.map((run) => [nameOf(run), run.status, run.is_test ? "yes" : "no", run.created_date, run.started_at, run.finished_at, howLong(runTime(run)), run.error, run.id]);
  const lines = [["Automation", "Status", "Test", "Created", "Started", "Finished", "Duration", "Error", "Run"], ...rows];
  return `\uFEFF${lines.map((line) => line.map(cell).join(",")).join("\r\n")}`;
}
