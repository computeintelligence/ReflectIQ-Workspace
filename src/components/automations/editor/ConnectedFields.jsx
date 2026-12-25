import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import TemplateInput, { INPUT } from "@/components/automations/editor/TemplateInput";
import { useFileSnapshot } from "@/components/automations/editor/variables";
import { getAppAction, renewWebhookKey, searchAppActions } from "@/lib/automation-fns";
import { keys, listFilesOfKind } from "@/lib/automations/client";
import { sheetColumns } from "@/lib/automations/forms";
import { listComposioConnectedApps } from "@/lib/composio-fns";
import { listCalendarAccountsFn, listMailAccountsFn } from "@/lib/mail-calendar-fns";
import { cn } from "@/lib/utils";

const Note = ({ children }) => <p className="text-[12.5px] leading-snug text-ink-muted">{children}</p>;
const NOTE_LINK = "font-semibold text-primary underline-offset-2 hover:underline";

const Loading = ({ children }) => (
  <p className="flex h-9 items-center gap-2 text-[12.5px] text-ink-muted">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    {children}
  </p>
);

const Failed = ({ retry, children }) => (
  <Note>
    {children}{" "}
    <button type="button" onClick={() => retry()} className={NOTE_LINK}>Try again</button>
  </Note>
);

export function FileField({ id, field, value, onChange }) {
  const { data: files, isPending, isError, refetch } = useQuery({ queryKey: [...keys.all, "files", field.kind], queryFn: () => listFilesOfKind(field.kind) });
  const [place, noun] = field.kind === "form" ? ["/forms", "form"] : ["/sheets", "spreadsheet"];
  if (isPending) return <Loading>Loading your {noun}s…</Loading>;
  if (isError) return <Failed retry={refetch}>We couldn't load your {noun}s.</Failed>;
  if (!files.length) return <Note>You have no {noun}s yet. <Link to={place} className={NOTE_LINK}>Create one</Link></Note>;
  const missing = value && !files.some((file) => file.id === value);
  return (
    <select
      id={id}
      value={value || ""}
      onChange={(event) => {
        const file = files.find((item) => item.id === event.target.value);
        onChange({ [field.name]: file?.id || "", [field.titleField]: file?.title || "", ...(field.kind === "sheet" ? { values: {} } : {}) });
      }}
      className={cn(INPUT, "h-9")}
    >
      <option value="">Choose a {noun}</option>
      {missing && <option value={value}>Deleted {noun}</option>}
      {files.map((file) => (
        <option key={file.id} value={file.id}>{file.title || `Untitled ${noun}`}</option>
      ))}
    </select>
  );
}

export function ColumnsField({ config, onChange }) {
  const { data: file, isPending, isError, refetch } = useFileSnapshot(config.fileId);
  if (isPending) return <Loading>Reading the columns…</Loading>;
  if (isError) return <Failed retry={refetch}>We couldn't read that spreadsheet.</Failed>;
  const columns = sheetColumns(file?.snapshot);
  if (!columns.length) {
    return (
      <Note>
        Put column names in the first row of <Link to="/sheets/$fileId" params={{ fileId: config.fileId }} className={NOTE_LINK}>this spreadsheet</Link>, then <button type="button" onClick={() => refetch()} className={NOTE_LINK}>check again</button>.
      </Note>
    );
  }
  return (
    <div className="space-y-2">
      {columns.map(({ column, name }) => (
        <div key={column}>
          <p className="mb-1 text-[11.5px] text-ink-muted">{name}</p>
          <TemplateInput label={name} value={config.values?.[name]} onChange={(value) => onChange({ ...config.values, [name]: value })} />
        </div>
      ))}
    </div>
  );
}

const ACCOUNTS = {
  mail: { load: listMailAccountsFn, noun: "mailbox" },
  calendar: { load: listCalendarAccountsFn, noun: "calendar" },
  any: { load: listComposioConnectedApps, noun: "app" },
};

export function AccountField({ id, field, value, onChange }) {
  const { load, noun } = ACCOUNTS[field.kind];
  const fetchAccounts = useServerFn(load);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: [...keys.all, "accounts", field.kind], queryFn: () => fetchAccounts(), staleTime: 60000 });
  const accounts = [...new Map((data || []).filter((app) => app.status === "ACTIVE").map((app) => [app.toolkit, app])).values()];
  const only = !value && field.kind !== "any" && accounts.length === 1 ? accounts[0].toolkit : "";

  // With one mailbox or calendar there is nothing to choose.
  useEffect(() => {
    if (only) onChange({ [field.name]: only });
  }, [only]);

  if (isPending) return <Loading>Loading your {noun === "mailbox" ? "mailboxes" : `${noun}s`}…</Loading>;
  if (isError) return <Failed retry={refetch}>We couldn't load your connected apps.</Failed>;
  const missing = value && !accounts.some((app) => app.toolkit === value);
  return (
    <div className="space-y-1.5">
      {(accounts.length > 0 || missing) && (
        <select
          id={id}
          value={value || ""}
          onChange={(event) => onChange({ [field.name]: event.target.value, ...(field.kind === "any" ? { tool: "", toolName: "", args: {}, required: [] } : {}) })}
          className={cn(INPUT, "h-9")}
        >
          <option value="">Choose {noun === "app" ? "an" : "a"} {noun}</option>
          {missing && <option value={value}>{value} (not connected)</option>}
          {accounts.map((app) => (
            <option key={app.toolkit} value={app.toolkit}>{app.name || app.toolkitName || app.toolkit}</option>
          ))}
        </select>
      )}
      {(!accounts.length || missing) && <Note>{missing ? "This account needs connecting again." : `No ${noun} is connected yet.`} <Link to="/integrations" className={NOTE_LINK}>Open Integrations</Link></Note>}
    </div>
  );
}

function ActionPicker({ toolkit, onPick }) {
  const search = useServerFn(searchAppActions);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const { data: tools, isPending, isError, refetch } = useQuery({ queryKey: [...keys.all, "tools", toolkit, term], queryFn: () => search({ data: { toolkit, search: term } }), staleTime: 300000 });

  return (
    <div className="rounded-xl border border-line">
      <label className="relative block border-b border-line">
        <span className="sr-only">Search actions</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search actions, like “create task”" className="h-9 w-full rounded-t-xl bg-transparent pl-9 pr-3 text-[13px] text-ink outline-none placeholder:text-ink-muted" />
      </label>
      <div className="max-h-64 overflow-y-auto p-1.5">
        {isPending && <div className="px-2"><Loading>Loading actions…</Loading></div>}
        {isError && <div className="p-2"><Failed retry={refetch}>We couldn't load this app's actions.</Failed></div>}
        {tools?.map((tool) => (
          <button key={tool.slug} type="button" onClick={() => onPick(tool)} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-canvas">
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
              <span className="truncate">{tool.name}</span>
              {tool.deletes && <span className="shrink-0 text-[11px] font-semibold text-destructive">Deletes data</span>}
            </span>
            <span className="line-clamp-2 text-[11.5px] leading-snug text-ink-muted">{tool.description}</span>
          </button>
        ))}
        {tools && !tools.length && <p className="p-2 text-[12.5px] text-ink-muted">No action matches.</p>}
      </div>
    </div>
  );
}

function ArgumentField({ field, value, onChange }) {
  const hint = [field.description, field.type === "array" && "One per line, or a list from an earlier step.", field.fallback && `Left empty: ${field.fallback}`].filter(Boolean).join(" ");
  const options = field.options.length ? field.options : field.type === "boolean" ? ["true", "false"] : null;
  return (
    <div>
      <p className="mb-1 text-[12px] font-semibold capitalize text-ink">
        {field.label}
        {field.required && <span className="font-normal normal-case text-ink-muted"> (needed)</span>}
      </p>
      {options && !String(value ?? "").includes("{{") ? (
        <select aria-label={field.label} value={value ?? ""} onChange={(event) => onChange(event.target.value)} className={cn(INPUT, "h-9")}>
          <option value="">Not set</option>
          {options.map((option) => (
            <option key={option} value={option}>{option === "true" ? "Yes" : option === "false" ? "No" : option}</option>
          ))}
        </select>
      ) : (
        <TemplateInput label={field.label} value={value} onChange={onChange} multiline={field.type === "object" || field.type === "array" || /body|content|message|description|text/i.test(field.name)} />
      )}
      {hint && <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-ink-muted" title={hint}>{hint}</p>}
    </div>
  );
}

export function ToolField({ config, onChange }) {
  const load = useServerFn(getAppAction);
  const [more, setMore] = useState(false);
  const { data: tool, isPending, isError, refetch } = useQuery({ queryKey: [...keys.all, "tool", config.tool], queryFn: () => load({ data: { slug: config.tool } }), enabled: Boolean(config.tool), staleTime: 300000 });
  const required = tool?.fields.filter((field) => field.required).map((field) => field.name).join(",");

  // The server's check needs to know which settings this action can't do without.
  useEffect(() => {
    if (required !== undefined && required !== (config.required || []).join(",")) onChange({ required: required ? required.split(",") : [] });
  }, [required]);

  if (!config.tool) return <ActionPicker toolkit={config.toolkit} onPick={(picked) => onChange({ tool: picked.slug, toolName: picked.name, args: {}, required: [] })} />;

  const isSet = (field) => config.args?.[field.name] !== undefined && config.args[field.name] !== "";
  const fields = [...(tool?.fields || [])].sort((a, b) => Number(b.required) - Number(a.required));
  const first = fields.some((field) => field.required) ? fields.filter((field) => field.required || isSet(field)) : fields.slice(0, 5);
  const shown = more ? fields : first;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{config.toolName}</span>
        <button type="button" onClick={() => onChange({ tool: "", toolName: "", args: {}, required: [] })} className={cn(NOTE_LINK, "text-[12.5px]")}>Change</button>
      </div>
      {isPending && <Loading>Loading its settings…</Loading>}
      {isError && <Failed retry={refetch}>We couldn't load this action's settings.</Failed>}
      {shown.map((field) => (
        <ArgumentField key={field.name} field={field} value={config.args?.[field.name]} onChange={(value) => onChange({ args: { ...config.args, [field.name]: value } })} />
      ))}
      {fields.length > first.length && (
        <button type="button" onClick={() => setMore((open) => !open)} className={cn(NOTE_LINK, "text-[12.5px]")}>
          {more ? "Show fewer settings" : `Show ${fields.length - first.length} more settings`}
        </button>
      )}
    </div>
  );
}

export function WebhookField({ automation }) {
  const queryClient = useQueryClient();
  const renew = useServerFn(renewWebhookKey);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const address = `${window.location.origin}/api/public-routes/automations/hook/${automation.webhook_key}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("We couldn't copy the address. Select it and copy it by hand.");
    }
  };
  const replace = async () => {
    if (!window.confirm("Replace this address? Services using the current one will stop working.")) return;
    setBusy(true);
    try {
      const { key } = await renew({ data: { id: automation.id } });
      queryClient.setQueryData(keys.one(automation.id), (current) => ({ ...current, webhook_key: key }));
      toast.success("New address ready");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1.5">
        <input readOnly aria-label="Webhook address" value={address} onFocus={(event) => event.target.select()} className={cn(INPUT, "h-9 font-mono text-[11.5px]")} />
        <button type="button" onClick={copy} aria-label="Copy the address" title="Copy" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line text-ink-muted hover:text-ink">
          {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        </button>
        <button type="button" onClick={replace} disabled={busy} aria-label="Replace the address" title="Replace" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line text-ink-muted hover:text-ink">
          <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} aria-hidden="true" />
        </button>
      </div>
      <Note>Send a POST request with JSON to this address. Keep it private: anyone who has it can start this automation while it's live.</Note>
    </div>
  );
}
