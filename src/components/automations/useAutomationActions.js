import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { fileNameOf, saveFile } from "@/components/automations/helpers";
import { retryAutomationRun, runAutomation, setAutomationActive } from "@/lib/automation-fns";
import { createAutomation, deleteAutomation, keys } from "@/lib/automations/client";
import { fromFile, toFile } from "@/lib/automations/transfer";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const DONE = { on: "turned on", off: "turned off", delete: "deleted" };

// Everything the page can do to an automation, with its messages.
export default function useAutomationActions() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeCall = useServerFn(setAutomationActive);
  const runCall = useServerFn(runAutomation);
  const retryCall = useServerFn(retryAutomationRun);
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.all });
  const onError = (error) => toast.error(error.message);

  const open = (id) => {
    refresh();
    navigate({ to: "/automations/$automationId", params: { automationId: id } });
  };
  const create = useMutation({ mutationFn: createAutomation, onSuccess: ({ id }) => open(id), onError });
  const importFile = useMutation({
    mutationFn: async (file) => {
      if (file.size > MAX_FILE_BYTES) throw new Error("That file is too large to be an automation.");
      return createAutomation(fromFile(await file.text()));
    },
    onSuccess: ({ id }) => {
      toast.success("Automation imported as a draft.");
      open(id);
    },
    onError,
  });
  const toggle = useMutation({
    mutationFn: ({ id, active }) => activeCall({ data: { id, active } }),
    onSuccess: (_, { active }) => toast.success(active ? "Turned on." : "Turned off."),
    onError,
    onSettled: refresh,
  });

  // One at a time, so a problem with one never stops the rest.
  const bulk = useMutation({
    mutationFn: async ({ action, items }) => {
      const failed = [];
      for (const item of items) {
        try {
          await (action === "delete" ? deleteAutomation(item.id) : activeCall({ data: { id: item.id, active: action === "on" } }));
        } catch (error) {
          failed.push({ name: item.name, message: error.message });
        }
      }
      return failed;
    },
    onSuccess: (failed, { action, items }) => {
      const done = items.length - failed.length;
      if (done) toast.success(`${done} ${done === 1 ? "automation" : "automations"} ${DONE[action]}.`);
      if (failed.length) toast.error(`${failed.length} couldn't be ${DONE[action]}. ${failed[0].name}: ${failed[0].message}`);
    },
    onSettled: refresh,
  });

  const follow = (promise) =>
    toast.promise(
      promise.finally(refresh).then(({ status }) => {
        if (status === "failed") throw new Error("The run failed. Open Run history to see why.");
        return status;
      }),
      { loading: "Running…", success: (status) => (status === "succeeded" ? "The run finished." : "The run is under way."), error: (error) => error.message }
    );

  return {
    refresh,
    open,
    create,
    importFile,
    toggle,
    bulk,
    runNow: (id) => follow(runCall({ data: { id, runId: crypto.randomUUID() } })),
    runAgain: (pastRunId) => follow(retryCall({ data: { id: pastRunId, runId: crypto.randomUUID() } })),
    duplicate: ({ name, description, graph }) => create.mutate({ name: `${name} copy`, description: description || "", graph }),
    startFrom: (template) => create.mutate({ name: template.name, description: template.description, graph: template.build() }),
    exportFile: (automation) => saveFile(`${fileNameOf(automation.name)}.json`, toFile(automation), "application/json"),
  };
}
