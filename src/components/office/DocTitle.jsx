import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

// The name of a file, editable in place. It saves when you leave the field or
// press Enter, so a rename never fights with typing.
export default function DocTitle({ value, onSave, placeholder = "Untitled", className }) {
  const [draft, setDraft] = useState(value || "");

  useEffect(() => {
    setDraft(value || "");
  }, [value]);

  const commit = () => {
    const next = draft.trim() || placeholder;
    if (next !== value) onSave(next);
  };

  return (
    <Input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      aria-label="File name"
      placeholder={placeholder}
      className={className || "h-11 max-w-md rounded-xl border-line bg-surface text-base font-semibold"}
    />
  );
}