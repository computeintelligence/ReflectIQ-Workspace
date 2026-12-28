import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Mail, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { addTeamMember, listTeam, removeTeamMember, updateTeamMember } from "@/lib/account-fns";
import { TEAM_ROLES } from "@/lib/billing";
import { useAccount } from "@/hooks/useAccount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Who is on the team and what each of them is allowed to do. Only the account owner
// sees this page; adding, changing a role and removing all run on the server.

const ROLE_LABEL = Object.fromEntries(TEAM_ROLES.map((role) => [role.id, role.label]));

export default function TeamPanel() {
  const { plan, account } = useAccount();
  const [members, setMembers] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", role: "member" });
  const [busy, setBusy] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError("");
    listTeam()
      .then(setMembers)
      .catch((err) => {
        setMembers([]);
        setError(err?.message || "We couldn't load your team.");
      });
  }, []);

  useEffect(() => {
    if (plan.teams) load();
  }, [load, plan.teams]);

  if (!plan.teams) {
    return (
      <section className="rounded-3xl bg-surface p-6 text-center shadow-soft ring-1 ring-line/60 sm:p-8">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-canvas text-ink ring-1 ring-line/60">
          <Users className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-[17px] font-medium text-ink">Teams come with Premium</h2>
        <p className="mx-auto mt-1.5 max-w-[420px] text-[13px] leading-relaxed text-ink-muted">
          Invite the people you work with, give each of them a role, and keep everyone's work in one workspace. Upgrade to add
          your first teammate.
        </p>
        <Link to="/billing" className="btn-brand mt-5 inline-flex h-10 items-center rounded-full px-5 text-[13px] font-medium">
          See plans
        </Link>
      </section>
    );
  }

  const invite = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const member = await addTeamMember({ data: form });
      setMembers((current) => [...(current || []), member]);
      setForm({ name: "", email: "", role: "member" });
      toast.success(`${member.email} was added to the team`);
    } catch (err) {
      setError(err?.message || "We couldn't add that person.");
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (member, role) => {
    setBusy(member.id);
    try {
      const updated = await updateTeamMember({ data: { id: member.id, role } });
      setMembers((current) => (current || []).map((row) => (row.id === member.id ? updated : row)));
      toast.success(`${member.name || member.email} is now ${ROLE_LABEL[role].toLowerCase()}`);
    } catch (err) {
      toast.error(err?.message || "We couldn't change that role.");
    } finally {
      setBusy("");
    }
  };

  const remove = async (member) => {
    setBusy(member.id);
    try {
      await removeTeamMember({ data: { id: member.id } });
      setMembers((current) => (current || []).filter((row) => row.id !== member.id));
      toast.success(`${member.name || member.email} was removed`);
    } catch (err) {
      toast.error(err?.message || "We couldn't remove that person.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <h2 className="text-[15px] font-medium text-ink">Add a team member</h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
          They join with this email address{account?.company_name ? ` in ${account.company_name}` : ""}. Choose a role now — you
          can change it at any time.
        </p>
        <form onSubmit={invite} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="member-name" className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Name
            </Label>
            <Input
              id="member-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Optional"
              className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]"
            />
          </div>
          <div>
            <Label htmlFor="member-email" className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Email
            </Label>
            <Input
              id="member-email"
              type="email"
              required
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="teammate@company.com"
              className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]"
            />
          </div>
          <div className="flex gap-2">
            <div className="min-w-[130px]">
              <Label className="mb-1.5 block text-[12.5px] font-medium text-ink">Role</Label>
              <Select value={form.role} onValueChange={(role) => setForm((current) => ({ ...current, role }))}>
                <SelectTrigger className="h-11 rounded-xl border-line bg-canvas/50 text-[13.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_ROLES.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={saving} className="btn-brand mt-[26px] h-11 rounded-full px-4 text-[13px]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
              <span className="ml-2">Add</span>
            </Button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
            {error}
          </p>
        )}
      </section>

      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-ink">Team</h2>
          <p className="text-[12px] tabular-nums text-ink-muted">{members ? `${members.length} of 50 seats` : "…"}</p>
        </div>

        {members === null ? (
          <div className="mt-4 space-y-2" aria-hidden="true">
            {[0, 1].map((row) => (
              <div key={row} className="h-14 animate-pulse rounded-2xl bg-muted/60" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-canvas/60 px-4 py-6 text-center ring-1 ring-line/60">
            <Mail className="mx-auto h-5 w-5 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
            <p className="mt-2 text-[13px] font-medium text-ink">No teammates yet</p>
            <p className="mt-1 text-[12px] text-ink-muted">Add the first person above and give them a role.</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line/70">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas text-[12px] font-semibold uppercase text-ink ring-1 ring-line/60">
                  {(member.name || member.email).slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-ink">{member.name || member.email}</p>
                  <p className="truncate text-[12px] text-ink-muted">
                    {member.name ? `${member.email} · ` : ""}
                    {member.status === "invited" ? "Invited" : "Active"}
                  </p>
                </div>
                <Select value={member.role} onValueChange={(role) => changeRole(member, role)} disabled={busy === member.id}>
                  <SelectTrigger className="h-9 w-[120px] rounded-full border-line text-[12.5px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEAM_ROLES.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => remove(member)}
                  disabled={busy === member.id}
                  aria-label={`Remove ${member.name || member.email}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-muted hover:text-destructive disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <dl className="mt-4 grid gap-2 rounded-2xl bg-canvas/50 p-4 text-[12px] leading-relaxed text-ink-muted ring-1 ring-line/60 sm:grid-cols-3">
          {TEAM_ROLES.map((role) => (
            <div key={role.id}>
              <dt className="font-medium text-ink">{role.label}</dt>
              <dd>{role.note}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
