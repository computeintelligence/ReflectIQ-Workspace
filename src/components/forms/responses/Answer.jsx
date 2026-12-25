import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { formatBytes } from "@/lib/office";
import { formatAnswer, isEmpty } from "@/lib/forms/form-logic";

function StoredFile({ file }) {
  const [busy, setBusy] = useState(false);
  const open = async () => {
    // Opened before the wait, so the browser still treats it as this click.
    const tab = window.open("", "_blank");
    setBusy(true);
    try {
      const { signed_url } = await backend.integrations.Core.CreateFileSignedUrl({ file_uri: file.uri, expires_in: 120 });
      if (tab) {
        tab.opener = null;
        tab.location = signed_url;
      } else window.location.assign(signed_url);
    } catch {
      tab?.close();
      toast.error("We couldn't open that file.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={open} disabled={busy} className="inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink hover:border-brand-violet/50">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4 text-brand-violet" aria-hidden="true" />}
      <span className="truncate">{file.name}</span>
      <span className="shrink-0 text-[12px] text-ink-muted">{formatBytes(file.size)}</span>
    </button>
  );
}

// One answer in full, whatever kind it is.
export default function Answer({ component, value }) {
  if (isEmpty(value)) return <span className="text-ink-muted">No answer</span>;
  if (component.type === "file") return <span className="flex flex-wrap gap-2">{(Array.isArray(value) ? value : []).map((file) => <StoredFile key={file.uri} file={file} />)}</span>;
  if (component.type === "signature") return <img src={value} alt="Signature" className="h-20 rounded-lg border border-line bg-white" />;
  if (component.type === "matrix") {
    return <ul className="space-y-0.5">{(component.rows || []).filter((row) => value[row.value]).map((row) => <li key={row.value}><span className="text-ink-muted">{row.label}:</span> {component.columns?.find((column) => column.value === value[row.value])?.label}</li>)}</ul>;
  }
  if (component.type === "ranking") return <ol className="list-inside list-decimal">{value.map((item) => <li key={item}>{formatAnswer({ ...component, type: "radio" }, item)}</li>)}</ol>;
  if (component.type === "url") {
    const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    return <a href={href} target="_blank" rel="noreferrer noopener" className="break-all font-medium text-brand-violet hover:underline">{value}</a>;
  }
  if (component.type === "email") return <a href={`mailto:${value}`} className="font-medium text-brand-violet hover:underline">{value}</a>;
  return <span className="whitespace-pre-wrap break-words">{`${component.prefix && component.type !== "slider" ? component.prefix : ""}${formatAnswer(component, value)}`}</span>;
}
