import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Building2, Check, ChevronsUpDown, ImagePlus, Loader2, Plus, Trash2, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import WorkspaceLogo from "@/components/WorkspaceLogo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWorkspace } from "@/hooks/useWorkspace";
import { createWorkspace, switchWorkspace } from "@/lib/workspace-fns";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "organization", label: "Organization", icon: Building2 },
  { id: "individual", label: "Individual", icon: UserRound },
];

const initialsOf = (member) =>
  (member?.name?.trim() || member?.email || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

// The faces of the people in the workspace, at the head of the menu.
function MemberFaces({ members }) {
  const shown = members.slice(0, 3);
  if (!shown.length) return null;
  return (
    <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
      {shown.map((member) => (
        <span
          key={member.id}
          className="grid h-[18px] w-[18px] place-items-center rounded-full bg-white text-[8px] font-semibold text-ink ring-1 ring-line/70 dark:bg-white/15 dark:text-white"
        >
          {initialsOf(member)}
        </span>
      ))}
    </span>
  );
}

// The workspace selector at the head of the menu: the workspace it speaks for, the
// people in it and its logo, with every other workspace and a way to start a new
// one behind it.
export default function WorkspaceSwitcher({ onNavigate }) {
  const { workspace, workspaces, members, organization, displayName, logoUrl, refresh, saveLogo, loading } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("organization");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [switching, setSwitching] = useState(null);
  const file = useRef(null);
  const queryClient = useQueryClient();

  const memberLabel = members.length ? `${members.length} member${members.length === 1 ? "" : "s"}` : "Just you";
  const currentName = workspace?.name || displayName;

  const onFile = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setUploading(true);
    try {
      await saveLogo(chosen);
      toast.success("Logo updated");
    } catch (error) {
      toast.error(error?.message || "We couldn't save that logo.");
    } finally {
      setUploading(false);
    }
  };

  const removeLogo = async () => {
    setUploading(true);
    try {
      await saveLogo(null);
      toast.success("Logo removed");
    } catch (error) {
      toast.error(error?.message || "We couldn't remove that logo.");
    } finally {
      setUploading(false);
    }
  };

  const choose = async (item) => {
    if (item.is_current) {
      setOpen(false);
      return;
    }
    setSwitching(item.id);
    try {
      await switchWorkspace({ data: { id: item.id } });
      await refresh();
      // Everything cached belonged to the workspace being left.
      await queryClient.invalidateQueries();
      toast.success(`Switched to ${item.name}`);
      setOpen(false);
    } catch (error) {
      toast.error(error?.message || "We couldn't switch workspaces.");
    } finally {
      setSwitching(null);
    }
  };

  const createNew = async (event) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    setSaving(true);
    try {
      await createWorkspace({ data: { name: clean, type } });
      await refresh();
      setName("");
      setAdding(false);
      setOpen(false);
      toast.success(`${clean} is ready`);
    } catch (error) {
      toast.error(error?.message || "We couldn't create that workspace.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Workspace: ${currentName}. Switch workspace`}
          className="flex w-full items-center gap-2 rounded-2xl border border-line/70 bg-white/80 p-2 text-left shadow-[0_10px_22px_-18px_rgba(35,38,90,0.7)] transition-colors hover:bg-white dark:bg-white/10 dark:hover:bg-white/15"
        >
          <WorkspaceLogo workspace={workspace} name={currentName} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium leading-tight text-ink">{currentName}</span>
            <span className="mt-1 flex items-center gap-1.5">
              <MemberFaces members={members} />
              <span className="truncate text-[10.5px] leading-none text-ink-muted">{memberLabel}</span>
            </span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.7} aria-hidden="true" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={8}
        collisionPadding={12}
        className="max-h-[min(70svh,440px)] w-[292px] overflow-y-auto rounded-3xl border-line/70 p-2"
      >
        <div className="flex items-center gap-2.5 px-2 pb-2 pt-1.5">
          <WorkspaceLogo workspace={workspace} name={currentName} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">{currentName}</p>
            <p className="truncate text-[11px] text-ink-muted">
              {organization ? "Organization" : "Individual"} · {memberLabel}
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 px-2 pb-2">
          <button
            type="button"
            onClick={() => file.current?.click()}
            disabled={uploading || !workspace}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-canvas text-[11.5px] font-medium text-ink ring-1 ring-line/70 transition-colors hover:bg-muted/70 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            )}
            {logoUrl ? "Change logo" : "Add logo"}
          </button>
          {logoUrl && (
            <button
              type="button"
              onClick={removeLogo}
              disabled={uploading}
              aria-label="Remove the workspace logo"
              title="Remove logo"
              className="grid h-8 w-8 place-items-center rounded-full bg-canvas text-ink-muted ring-1 ring-line/70 transition-colors hover:text-ink disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            </button>
          )}
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={onFile} />
        </div>

        <div className="my-1 h-px bg-line/70" />

        <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Workspaces</p>
        <ul className="space-y-0.5">
          {workspaces.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => choose(item)}
                aria-current={item.is_current ? "true" : undefined}
                className={cn(
                  "flex w-full items-center gap-2 rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-muted/70",
                  item.is_current && "bg-muted/50",
                )}
              >
                <WorkspaceLogo workspace={item} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] text-ink">{item.name}</span>
                  <span className="block truncate text-[10.5px] text-ink-muted">
                    {item.type === "organization" ? "Organization" : "Individual"}
                  </span>
                </span>
                {switching === item.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-muted" aria-hidden="true" />
                ) : (
                  item.is_current && <Check className="h-3.5 w-3.5 text-ink" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
          {!workspaces.length && !loading && (
            <li className="px-2 py-1.5 text-[11.5px] text-ink-muted">Your workspace appears once your account is set up.</li>
          )}
        </ul>

        {adding ? (
          <form onSubmit={createNew} className="mt-1.5 rounded-2xl bg-canvas/70 p-2 ring-1 ring-line/60">
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Workspace name"
              aria-label="New workspace name"
              maxLength={80}
              className="h-9 w-full rounded-xl bg-surface px-2.5 text-[12.5px] text-ink outline-none ring-1 ring-line/70 placeholder:text-ink-muted focus:ring-ink/30"
            />
            <div className="mt-1.5 flex gap-1">
              {TYPES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setType(id)}
                  aria-pressed={type === id}
                  className={cn(
                    "inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors",
                    type === id ? "bg-surface text-ink shadow-sm ring-1 ring-line/70" : "text-ink-muted hover:text-ink",
                  )}
                >
                  <Icon className="h-3 w-3" strokeWidth={1.7} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="btn-brand h-8 flex-1 rounded-full text-[11.5px] font-medium disabled:opacity-60"
              >
                {saving ? "Creating…" : "Create workspace"}
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-8 rounded-full px-2.5 text-[11.5px] text-ink-muted transition-colors hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-1 flex w-full items-center gap-2 rounded-2xl px-2 py-2 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-muted/70 hover:text-ink"
          >
            <Plus className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            New workspace
          </button>
        )}

        <div className="my-1 h-px bg-line/70" />
        <Link
          to="/teams"
          onClick={() => {
            setOpen(false);
            onNavigate?.();
          }}
          className="flex items-center gap-2 rounded-2xl px-2 py-2 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-muted/70 hover:text-ink"
        >
          <Users className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          Team members
        </Link>
      </PopoverContent>
    </Popover>
  );
}
