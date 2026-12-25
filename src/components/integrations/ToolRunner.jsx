import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Play, Sparkles } from "lucide-react";
import { listComposioTools, runComposioTool } from "@/lib/composio-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Hacker News is the catalog's read-only app that needs no account of its own, so
// a first real tool call can be made before anything is connected.
const NO_ACCOUNT_TOOLKITS = [{ slug: "hackernews", name: "Hacker News" }];

const PREVIEW_LIMIT = 4000;

function pretty(value) {
  const text = JSON.stringify(value, null, 2);
  if (!text) return "";
  return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT)}\n…` : text;
}

// One app's tools, and a real call against the provider. The result shown here is
// the provider's own answer, not a preview.
export default function ToolRunner({ connections }) {
  const loadTools = useServerFn(listComposioTools);
  const callTool = useServerFn(runComposioTool);

  const choices = useMemo(() => {
    const connected = connections
      .filter((connection) => connection.status === "ACTIVE")
      .map((connection) => ({ slug: connection.toolkit, name: connection.toolkitName || connection.toolkit }));
    const unique = [...new Map(connected.map((choice) => [choice.slug, choice])).values()];
    return [...unique, ...NO_ACCOUNT_TOOLKITS.filter((app) => !unique.some((choice) => choice.slug === app.slug))];
  }, [connections]);

  const [toolkit, setToolkit] = useState("");
  const [tools, setTools] = useState(null);
  const [toolsError, setToolsError] = useState("");
  const [toolSlug, setToolSlug] = useState("");
  const [args, setArgs] = useState("{}");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [runError, setRunError] = useState("");

  useEffect(() => {
    const stillThere = choices.some((choice) => choice.slug === toolkit);
    if (!stillThere) setToolkit(choices[0]?.slug || "");
  }, [choices, toolkit]);

  useEffect(() => {
    if (!toolkit) return undefined;
    let alive = true;
    setTools(null);
    setToolsError("");
    setToolSlug("");
    setResult(null);
    setRunError("");
    loadTools({ data: { toolkitSlug: toolkit } })
      .then((list) => {
        if (!alive) return;
        setTools(list);
        setToolSlug(list[0]?.slug || "");
      })
      .catch((error) => alive && setToolsError(error?.message || "We couldn't load this app's tools."));
    return () => {
      alive = false;
    };
  }, [toolkit, loadTools]);

  const tool = tools?.find((item) => item.slug === toolSlug) || null;
  const parameters = Object.entries(tool?.inputParameters?.properties || {});

  const run = async () => {
    if (!tool) return;
    let parsed;
    try {
      parsed = args.trim() ? JSON.parse(args) : {};
    } catch {
      setRunError('The arguments need to be valid JSON, for example {"query": "design"}.');
      return;
    }
    setRunning(true);
    setRunError("");
    setResult(null);
    try {
      setResult(await callTool({ data: { toolSlug: tool.slug, version: tool.version, args: parsed } }));
    } catch (error) {
      setRunError(error?.message || "That tool call didn't go through. Please try again.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-violet/10 text-brand-violet">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-ink">Try a tool call</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Run one of an app's tools for real. The answer below comes straight from the app.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-muted">App</span>
          <select
            value={toolkit}
            onChange={(event) => setToolkit(event.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-brand-blue"
          >
            {choices.map((choice) => (
              <option key={choice.slug} value={choice.slug}>
                {choice.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-muted">Tool</span>
          <select
            value={toolSlug}
            onChange={(event) => {
              setToolSlug(event.target.value);
              setResult(null);
              setRunError("");
            }}
            disabled={!tools?.length}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-brand-blue disabled:opacity-60"
          >
            {(tools || []).map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
            {!tools?.length && <option value="">{toolsError ? "No tools" : "Loading…"}</option>}
          </select>
        </label>
      </div>

      {toolsError && <p className="mt-3 text-xs text-red-600">{toolsError}</p>}

      {tool && (
        <div className="mt-4">
          <p className="text-xs leading-relaxed text-ink-muted">{tool.description}</p>
          {parameters.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {parameters.map(([name, schema]) => (
                <li
                  key={name}
                  title={schema?.description || ""}
                  className="rounded-lg bg-ink/5 px-2 py-1 text-[11px] font-medium text-ink-muted"
                >
                  {name}
                  <span className="ml-1 font-normal opacity-70">{schema?.type}</span>
                </li>
              ))}
            </ul>
          )}
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs font-medium text-ink-muted">Arguments (JSON)</span>
            <textarea
              value={args}
              onChange={(event) => setArgs(event.target.value)}
              rows={3}
              spellCheck={false}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-mono text-xs text-ink outline-none focus:border-brand-blue"
            />
          </label>
          <div className="mt-3 flex items-center gap-3">
            <Button
              onClick={run}
              disabled={running}
              className="h-11 rounded-xl bg-brand-blue px-4 text-sm font-semibold text-white hover:bg-brand-blue/90"
            >
              {running ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {running ? "Running…" : "Run tool"}
            </Button>
            {result && (
              <span className="text-xs font-medium text-emerald-600">
                {result.successful ? "Worked" : "Returned an error"}
              </span>
            )}
          </div>
        </div>
      )}

      {runError && <p className="mt-3 text-xs text-red-600">{runError}</p>}

      {result && (
        <div className="mt-4">
          <pre
            className={cn(
              "max-h-72 overflow-auto rounded-xl border border-line bg-ink/[0.03] p-3",
              "font-mono text-[11px] leading-relaxed text-ink"
            )}
          >
            {pretty(result.data)}
          </pre>
          {result.logId && <p className="mt-2 font-mono text-[11px] text-ink-muted">Composio log {result.logId}</p>}
        </div>
      )}
    </section>
  );
}
