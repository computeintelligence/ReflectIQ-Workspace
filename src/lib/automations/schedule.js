import { Cron } from "croner";

// A schedule trigger's settings as a cron expression, and the moments it falls on.
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MIN_GAP_MS = 5 * 60 * 1000;

export function cronOf(config) {
  const [hour, minute] = String(config.time || "09:00").split(":").map(Number);
  switch (config.every) {
    case "minutes":
      return `*/${Number(config.minutes) || 15} * * * *`;
    case "hour":
      return "0 * * * *";
    case "week":
      return `${minute} ${hour} * * ${(config.days || []).join(",")}`;
    case "month":
      return `${minute} ${hour} ${config.monthday || "1"} * *`;
    case "cron":
      return String(config.cron || "").trim();
    default:
      return `${minute} ${hour} * * *`;
  }
}

export function nextRuns(config, count = 1, from = new Date()) {
  const expression = cronOf(config);
  // Five fields only: a sixth would mean seconds, which the runner can't keep.
  if (expression.split(/\s+/).length !== 5) throw new Error("Use five parts: minute, hour, day, month and weekday.");
  return new Cron(expression, { timezone: config.timezone || "UTC", paused: true }).nextRuns(count, from);
}

// What is wrong with a schedule, or an empty string.
export function scheduleProblem(config) {
  if (config.every === "week" && !config.days?.length) return "Choose at least one day.";
  let runs;
  try {
    runs = nextRuns(config, 30);
  } catch (error) {
    return config.every === "cron" ? `That cron expression doesn't work. ${error.message}` : "Check the time and time zone.";
  }
  if (!runs.length) return "This schedule never happens.";
  if (runs.some((run, index) => index && run - runs[index - 1] < MIN_GAP_MS)) return "Schedules can run at most every 5 minutes.";
  return "";
}

export function describeSchedule(config) {
  const at = config.time || "09:00";
  switch (config.every) {
    case "minutes":
      return `Every ${config.minutes} minutes`;
    case "hour":
      return "Every hour";
    case "week":
      return `${(config.days || []).map((day) => WEEKDAYS[Number(day)]).join(", ") || "No days"} at ${at}`;
    case "month":
      return `${config.monthday === "L" ? "Last day" : `Day ${config.monthday}`} of the month at ${at}`;
    case "cron":
      return config.cron || "Custom schedule";
    default:
      return `Every day at ${at}`;
  }
}
