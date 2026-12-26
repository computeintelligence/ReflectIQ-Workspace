import { useState } from "react";
import { X } from "lucide-react";

const MAX_LABELS = 8;
const MAX_LENGTH = 24;
export const addLabel = (labels, text) => {
  const label = text.trim().slice(0, MAX_LENGTH);
  const taken = labels.some((item) => item.toLowerCase() === label.toLowerCase());
  return label && !taken && labels.length < MAX_LABELS ? [...labels, label] : labels;
};

// `text` is the label still being typed, held by the form so saving keeps it.
export default function LabelsInput({ id, labels, text, known, onChange, onText }) {
  const [message, setMessage] = useState("");
  const add = (value) => {
    if (!value.trim()) return;
    const next = addLabel(labels, value);
    setMessage(next === labels ? (labels.length >= MAX_LABELS ? `Up to ${MAX_LABELS} labels.` : "That label is already there.") : "");
    if (next !== labels) onChange(next);
    onText("");
  };
  const spare = known.filter((label) => !labels.some((item) => item.toLowerCase() === label.toLowerCase())).slice(0, 6);
  return (
    <div className="space-y-2">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-[20px] bg-canvas px-2 py-1.5 ring-1 ring-line focus-within:ring-ring">
        {labels.map((label) => (
          <span key={label} className="flex h-7 max-w-full items-center gap-1 rounded-full bg-surface pl-3 pr-1 text-[12.5px] text-ink ring-1 ring-line/70">
            <span className="truncate">{label}</span>
            <button type="button" onClick={() => onChange(labels.filter((item) => item !== label))} aria-label={`Remove ${label}`} className="grid h-5 w-5 place-items-center rounded-full text-ink-muted hover:text-ink"><X className="h-3 w-3" aria-hidden="true" /></button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          maxLength={MAX_LENGTH}
          placeholder={labels.length ? "" : "Add a label, then press Enter"}
          onChange={(event) => (event.target.value.endsWith(",") ? add(event.target.value.slice(0, -1)) : onText(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && text.trim()) {
              event.preventDefault();
              add(text);
            } else if (event.key === "Backspace" && !text) onChange(labels.slice(0, -1));
          }}
          className="h-7 min-w-24 flex-1 bg-transparent px-2 text-[13.5px] text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      {message && <p role="status" className="text-[12.5px] text-ink-muted">{message}</p>}
      {spare.length > 0 && labels.length < MAX_LABELS && (
        <div className="flex flex-wrap gap-1.5">
          {spare.map((label) => <button key={label} type="button" onClick={() => add(label)} className="h-7 max-w-full truncate rounded-full px-3 text-[12.5px] text-ink-muted ring-1 ring-line/80 hover:bg-muted hover:text-ink">{label}</button>)}
        </div>
      )}
    </div>
  );
}
