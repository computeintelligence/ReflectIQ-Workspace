import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import FormDialog, { FIELD } from "@/components/automations/dialogs/FormDialog";
import { saveDraft } from "@/lib/automations/client";

export default function RenameDialog({ automation, onClose, onSaved }) {
  const [name, setName] = useState(automation.name);
  const save = useMutation({
    mutationFn: () => saveDraft(automation.id, { name: name.trim() }),
    onSuccess: () => {
      toast.success("Renamed.");
      onSaved();
      onClose();
    },
  });
  return (
    <FormDialog title="Rename automation" description="Pick a name you will recognise in the list and in alerts." save={save} disabled={!name.trim()} onSubmit={() => save.mutate()} onClose={onClose}>
      <input autoFocus aria-label="Name" value={name} maxLength={120} onFocus={(event) => event.target.select()} onChange={(event) => setName(event.target.value)} className={FIELD} />
    </FormDialog>
  );
}
