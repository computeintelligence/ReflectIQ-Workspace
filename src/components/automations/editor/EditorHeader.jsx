import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, CloudOff, GitCommitVertical, History, Loader2, Play, Redo2, Rocket, Undo2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const ICON_BUTTON = "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent";

function SaveState({ state, onRetry }) {
  if (state === "error") {
    return (
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-semibold text-destructive">
        <CloudOff className="h-3.5 w-3.5" aria-hidden="true" /> Not saved. Try again
      </button>
    );
  }
  return state === "saved" ? <span className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5" aria-hidden="true" /> Saved</span> : <span>Saving…</span>;
}

// The editor's own bar: the name, whether it is live, and the buttons to test it
// and put it to work.
export default function EditorHeader({ workflow, active, published, changed, errors, testing, publishing, showRuns, onToggleRuns, onVersions, onTest, onPublish, onActive }) {
  const { name, setName, saveState, flush, undo, redo, canUndo, canRedo } = workflow;
  const status = active ? (changed ? "Live, with changes not published" : "Live") : published ? "Turned off" : "Draft";
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface px-2 sm:px-3">
      <Link to="/automations" aria-label="Back to automations" title="Back to automations" className={ICON_BUTTON}><ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
      <div className="min-w-0 flex-1 px-1">
        <input
          aria-label="Automation name"
          value={name}
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          className="w-full max-w-md truncate rounded-md bg-transparent text-sm font-semibold text-ink outline-none focus:bg-canvas"
        />
        <p className="flex items-center gap-2 truncate text-[11.5px] text-ink-muted">
          <span className={cn("inline-flex items-center gap-1.5 truncate", active && "font-semibold text-emerald-700 dark:text-emerald-400")}>
            {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />}
            {status}
          </span>
          <span className="hidden sm:inline" role="status"><SaveState state={saveState} onRetry={() => flush().catch(() => {})} /></span>
        </p>
      </div>

      <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo" className={cn(ICON_BUTTON, "hidden sm:grid")}><Undo2 className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo" className={cn(ICON_BUTTON, "hidden sm:grid")}><Redo2 className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" onClick={onToggleRuns} aria-pressed={showRuns} aria-label="Runs" title="Runs" className={cn(ICON_BUTTON, showRuns && "bg-canvas text-ink")}><History className="h-4 w-4" aria-hidden="true" /></button>
      {published && <button type="button" onClick={onVersions} aria-label="Versions" title="Versions" className={cn(ICON_BUTTON, "hidden sm:grid")}><GitCommitVertical className="h-4 w-4" aria-hidden="true" /></button>}
      {published && <Switch checked={active} onCheckedChange={onActive} disabled={publishing} aria-label={active ? "Turn off" : "Turn on"} className="mx-1" />}
      <button type="button" onClick={onTest} disabled={testing} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-50">
        {testing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        <span className="hidden sm:inline">Test</span>
        <span className="sr-only sm:hidden">Test</span>
      </button>
      <button
        type="button"
        onClick={onPublish}
        disabled={publishing || (active && !changed)}
        title={errors ? `${errors} ${errors === 1 ? "thing" : "things"} to fix first` : undefined}
        className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold disabled:opacity-50"
      >
        {publishing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Rocket className="h-4 w-4" aria-hidden="true" />}
        {published ? "Publish" : "Turn on"}
      </button>
    </header>
  );
}
