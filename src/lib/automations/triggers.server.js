import { listMail } from "@/lib/mail-calendar.server";
import { requireAccess } from "@/lib/automations/actions.server";
import { readAnswers } from "@/lib/automations/forms";
import { StepError } from "@/lib/automations/step-error.server";

const FILE_LINKS = { sheet: "/sheets/", slides: "/slides/", form: "/forms/" };

export function inboxQuery(toolkit, query) {
  // Without this the search covers sent mail too, and an automation that replies
  // would start itself again.
  return (toolkit === "gmail" ? `in:inbox ${query || ""}` : query || "").trim();
}

export async function readInbox(userId, config, limit) {
  await requireAccess(userId, config.toolkit, "read");
  const { messages } = await listMail({ userId, toolkit: config.toolkit, query: inboxQuery(config.toolkit, config.query), limit });
  return messages.map(({ id, threadId, from, to, subject, snippet, date }) => ({ id, threadId, from, to, subject, snippet, date }));
}

export function scheduleData(when, timeZone) {
  return {
    scheduled_for: when.toLocaleString("sv-SE", { timeZone }).slice(0, 16),
    date: when.toLocaleDateString("sv-SE", { timeZone }),
    weekday: when.toLocaleDateString("en-GB", { timeZone, weekday: "long" }),
  };
}

const parseSample = (text) => {
  try {
    return JSON.parse(text || "{}");
  } catch {
    throw new StepError("The example data isn't valid JSON.");
  }
};

// A test run starts from the most recent real thing the trigger would have seen,
// so what later steps receive looks exactly like it will when it is live.
export async function sampleTrigger({ admin, userId, node }) {
  const { kind, config } = node.data;
  const newest = async (query, missing) => {
    const { data, error } = await query.order("created_date", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new StepError(missing);
    return data.id;
  };
  switch (kind) {
    case "trigger.form":
      return {
        response_id: await newest(
          admin.from("form_responses").select("id").eq("form_id", config.formId).eq("owner_id", userId),
          "This form has no answers yet. Submit one, then test again."
        ),
      };
    case "trigger.file": {
      let query = admin.from("doc_files").select("id").eq("user_id", userId);
      if (config.fileKind !== "any") query = query.eq("kind", config.fileKind);
      return { file_id: await newest(query, "There is no file like that in your Storage yet.") };
    }
    case "trigger.email": {
      const [message] = await readInbox(userId, config, 1);
      if (!message) throw new StepError("No message in that mailbox matches yet.");
      return message;
    }
    case "trigger.webhook":
      return { body: parseSample(config.sample) };
    case "trigger.schedule":
      return scheduleData(new Date(), config.timezone || "UTC");
    default:
      return parseSample(config.sample);
  }
}

// Events are queued as bare ids; what they point at is read when the run starts.
export async function triggerOutput({ admin, userId, kind, data }) {
  if (kind === "trigger.form") {
    const { data: response } = await admin.from("form_responses").select("*").eq("id", data.response_id).eq("owner_id", userId).maybeSingle();
    if (!response) throw new StepError("The answer that started this run was deleted.");
    const { data: form } = await admin.from("doc_files").select("title, snapshot").eq("id", response.form_id).eq("user_id", userId).maybeSingle();
    if (!form) throw new StepError("The form that started this run was deleted.");
    return {
      ...readAnswers(form.snapshot, response.data),
      form_title: form.title || "Untitled form",
      submitted_at: response.created_date,
      response_id: response.id,
    };
  }
  if (kind === "trigger.file") {
    const { data: file } = await admin.from("doc_files").select("id, kind, title, description, folder").eq("id", data.file_id).eq("user_id", userId).maybeSingle();
    if (!file) throw new StepError("The file that started this run was deleted.");
    return { ...file, link: FILE_LINKS[file.kind] ? FILE_LINKS[file.kind] + file.id : "/storage" };
  }
  return { started_at: new Date().toISOString(), ...data };
}
