import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, CreditCard, ImagePlus, Loader2, LogOut, Mail, Sparkles, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import AccountForm from "@/components/account/AccountForm";
import BillingPanel from "@/components/billing/BillingPanel";
import PageHero from "@/components/PageHero";
import AiSettingsPanel from "@/components/profile/AiSettingsPanel";
import TeamPanel from "@/components/teams/TeamPanel";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccount } from "@/hooks/useAccount";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "Profile — ReflectIQ Workspace" }] }),
  component: ProfilePage,
});

const TABS = [
  { id: "details", label: "Details", icon: UserRound },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "assistant", label: "AI agent", icon: Sparkles },
  { id: "team", label: "Team", icon: Users },
];

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-canvas/60 px-4 py-3 ring-1 ring-line/60">
      <p className="text-[20px] font-medium tracking-tight tabular-nums text-ink">{value}</p>
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const { user, logout } = useAuth();
  const { account, plan, refresh } = useAccount();
  const { workspace, displayName, logoUrl, saveLogo } = useWorkspace();
  const [tab, setTab] = useState("details");
  const [draftType, setDraftType] = useState("individual");
  const [books, setBooks] = useState(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const logoFile = useRef(null);

  useEffect(() => {
    if (account?.type) setDraftType(account.type);
  }, [account?.type]);

  useEffect(() => {
    let alive = true;
    backend.entities.Book.list({ sort: "-updated_date", limit: 100 })
      .then((page) => {
        if (alive) setBooks(page?.items || []);
      })
      .catch(() => {
        if (alive) setBooks([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const isOrganization = (account?.type || draftType) === "organization";

  const changeLogo = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setLogoBusy(true);
    try {
      await saveLogo(chosen);
      toast.success("Logo updated");
    } catch (error) {
      toast.error(error?.message || "We couldn't save that logo.");
    } finally {
      setLogoBusy(false);
    }
  };
  const totalWords = (books || []).reduce((sum, book) => sum + (book.word_count || 0), 0);
  const memberSince = user?.created_date
    ? new Date(user.created_date).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <div className="w-full space-y-6">
      <PageHero
        lead="Your"
        title="profile"
        subtitle={
          isOrganization
            ? "Your organization's details, plan, assistant and team in one place."
            : "Your details, plan and assistant in one place."
        }
      />

      <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative shrink-0">
            <UserAvatar user={user} name={displayName} logoUrl={logoUrl} size="lg" />
            <button
              type="button"
              onClick={() => logoFile.current?.click()}
              disabled={logoBusy || !workspace}
              aria-label="Change workspace logo"
              title="Change logo"
              className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-surface text-ink-muted ring-1 ring-line/70 transition-colors hover:text-ink disabled:opacity-60"
            >
              {logoBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
            <input ref={logoFile} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={changeLogo} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-medium text-ink">{displayName}</p>
            <p className="flex items-center gap-1.5 truncate text-sm text-ink-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              {user?.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink ring-1 ring-line/60">
                {isOrganization ? <Building2 className="h-3 w-3" aria-hidden="true" /> : <UserRound className="h-3 w-3" aria-hidden="true" />}
                {isOrganization ? "Organization" : "Individual"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {plan.name} plan
              </span>
              {memberSince && <span className="text-[11.5px] text-ink-muted">Member since {memberSince}</span>}
            </div>
          </div>
          <Button onClick={() => logout()} variant="outline" className="h-10 rounded-full border-line bg-surface px-4 text-[12.5px] font-medium">
            <LogOut className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            Sign out
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Documents" value={books ? books.length : "—"} />
          <Stat label="Words written" value={totalWords.toLocaleString("en-US")} />
          <Stat label="Designs" value={(books || []).filter((book) => book.design).length} />
        </div>
      </section>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-full bg-muted/60 p-1 sm:w-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <TabsTrigger key={id} value={id} className="h-9 gap-1.5 rounded-full px-3.5 text-[12.5px] data-[state=active]:bg-surface data-[state=active]:shadow-sm">
              <Icon className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="details" className="mt-0">
          <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-medium text-ink">Account details</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
                  {isOrganization ? "What the workspace and its invoices say about your organization." : "The personal details behind your account."}
                </p>
              </div>
              <div className="flex rounded-full bg-muted/70 p-1" role="group" aria-label="Account type">
                {[
                  { id: "individual", label: "Individual", icon: UserRound },
                  { id: "organization", label: "Organization", icon: Building2 },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDraftType(id)}
                    aria-pressed={draftType === id}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors",
                      draftType === id ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5">
              <AccountForm
                key={draftType}
                type={draftType}
                account={draftType === account?.type ? account : { ...account, company_name: "", company_size: "", industry: "", website: "", registration_number: "", billing_email: "", address: "" }}
                email={user?.email}
                onSaved={() => refresh()}
                submitLabel="Save details"
              />
            </div>
          </section>
        </TabsContent>

        <TabsContent value="billing" className="mt-0">
          <BillingPanel />
        </TabsContent>

        <TabsContent value="assistant" className="mt-0">
          <AiSettingsPanel />
        </TabsContent>

        <TabsContent value="team" className="mt-0">
          <TeamPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
