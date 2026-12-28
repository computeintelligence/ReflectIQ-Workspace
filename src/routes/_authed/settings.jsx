import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Download, Loader2, LogOut, Moon, Settings, Sun, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { useAuth } from "@/lib/AuthContext";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useTheme } from "@/components/ThemeProvider";
import PageHero from "@/components/PageHero";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/settings")({
  ssr: false,
  head: () => ({ meta: [{ title: "Settings — ReflectIQ Workspace" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, logout } = useAuth();
  const { displayName, logoUrl } = useWorkspace();
  const { theme, setTheme } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const exportData = async () => {
    setExporting(true);
    setExportError("");
    try {
      const [documentPage, assetPage, notificationPage] = await Promise.all([
        backend.entities.Book.list({ sort: "-created_date", limit: 200 }),
        backend.entities.Asset.list({ sort: "-created_date", limit: 200 }),
        backend.entities.Notification.list({ sort: "-created_date", limit: 200 }),
      ]);
      const payload = {
        exported_at: new Date().toISOString(),
        account: { name: user?.full_name || null, email: user?.email || null },
        documents: documentPage.items,
        assets: assetPage.items,
        notifications: notificationPage.items,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "reflectiq-workspace-export.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } catch (error) {
      setExportError(error?.message || "We couldn't build your export. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const deleteEverything = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await Promise.all([
        backend.entities.Book.deleteMany({ created_by_id: user.id }),
        backend.entities.Asset.deleteMany({ created_by_id: user.id }),
        backend.entities.Notification.deleteMany({ created_by_id: user.id }),
        backend.entities.Workspace.deleteMany({ created_by_id: user.id }),
      ]);
      toast.success("Your workspace data was deleted");
    } catch (error) {
      setDeleteError(error?.message || "We couldn't delete everything. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHero lead="Your" title="settings" subtitle="Appearance, notifications and your data." />

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="xl:col-span-2 rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <div className="flex items-center gap-3.5">
            <UserAvatar user={user} name={displayName} logoUrl={logoUrl} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium text-ink">{displayName}</p>
              <p className="truncate text-sm text-ink-muted">{user?.email}</p>
            </div>
            <Button
              asChild
              variant="outline"
              className="h-10 shrink-0 rounded-full border-line bg-surface px-3 text-xs font-medium text-ink"
            >
              <Link to="/profile">
                <UserRound className="mr-1.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                Profile
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Your documents and files are private to this account.
          </p>
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Appearance</h2>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              )}
              <Label htmlFor="dark-theme" className="text-sm font-medium text-ink">
                Dark theme
              </Label>
            </div>
            <Switch
              id="dark-theme"
              checked={theme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              aria-label="Dark theme"
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Your choice is remembered on this device and follows your system setting until you change it.
          </p>
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Notifications</h2>
          <p className="mt-1 text-sm text-ink-muted">Document updates and import receipts live here.</p>
          <Button
            asChild
            variant="outline"
            className="mt-4 h-11 rounded-full border-line bg-surface px-4 text-sm font-medium"
          >
            <Link to="/notifications">
              <Bell className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              Open notifications
            </Link>
          </Button>
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Your data</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Download everything as JSON, or start fresh by deleting every document, file and notification
            in this workspace.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              onClick={exportData}
              disabled={exporting}
              variant="outline"
              className="h-11 rounded-full border-line bg-surface px-4 text-sm font-medium"
            >
              {exporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              )}
              {exporting ? "Preparing…" : "Export my data"}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className="h-11 rounded-full border-destructive/30 px-4 text-sm font-medium text-destructive hover:bg-destructive/5"
                >
                  <Trash2 className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  Delete all my data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete everything in your workspace?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Every document, imported file and notification is removed for this account. Your login
                    stays, but this can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="h-11 rounded-full">Keep my data</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={deleteEverything}
                    disabled={deleting}
                    className="h-11 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {deleting ? "Deleting…" : "Delete everything"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          {exportError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {exportError}
            </p>
          )}
          {deleteError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {deleteError}
            </p>
          )}
        </section>

        <section className="rounded-3xl bg-surface p-5 shadow-soft ring-1 ring-line/60 sm:p-6">
          <h2 className="text-[16px] font-medium tracking-tight text-ink">Session</h2>
          <Button
            onClick={() => logout()}
            variant="outline"
            className="mt-4 h-11 rounded-full border-line bg-surface px-4 text-sm font-medium"
          >
            <LogOut className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            Sign out
          </Button>
        </section>
      </div>
    </div>
  );
}