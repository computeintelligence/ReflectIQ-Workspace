import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createComposioCustomApp } from "@/lib/composio-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Bring your own app: any remote MCP server becomes an integration whose tools
// ReflectIQ can use, next to the catalog's. It stays private to this account.
export default function AddCustomIntegrationDialog({ onCreated }) {
  const navigate = useNavigate();
  const create = useServerFn(createComposioCustomApp);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [mcpUrl, setMcpUrl] = useState("");
  const [authMode, setAuthMode] = useState("none");
  const [discoveryUrl, setDiscoveryUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setName("");
    setMcpUrl("");
    setAuthMode("none");
    setDiscoveryUrl("");
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await create({
        data: {
          name: name.trim(),
          mcpUrl: mcpUrl.trim(),
          authMode,
          discoveryUrl: authMode === "oauth" ? discoveryUrl.trim() : undefined,
        },
      });
      setOpen(false);
      reset();
      toast.success(`${name.trim()} is in your catalog now.`);
      onCreated?.();
      // Straight to the new integration, where it can be connected and limited.
      if (result?.slug) navigate({ to: "/integrations/$toolkit", params: { toolkit: result.slug } });
    } catch (submitError) {
      setError(submitError?.message || "We couldn't add that integration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-full border-line bg-surface px-3.5 text-xs font-medium text-ink">
          <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          Add custom integration
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl border-line bg-surface sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[17px] font-medium tracking-tight text-ink">Add a custom integration</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-ink-muted">
            Point ReflectIQ at a remote MCP server. Its tools join the catalog for this workspace, and each
            person connects their own account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="custom-name" className="text-xs font-medium text-ink">
              Name
            </Label>
            <Input
              id="custom-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Acme CRM"
              required
              minLength={2}
              maxLength={60}
              className="h-10 rounded-full border-line bg-surface text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-url" className="text-xs font-medium text-ink">
              MCP server URL
            </Label>
            <Input
              id="custom-url"
              type="url"
              value={mcpUrl}
              onChange={(event) => setMcpUrl(event.target.value)}
              placeholder="https://mcp.acme.com/mcp"
              required
              className="h-10 rounded-full border-line bg-surface text-sm"
            />
            <p className="text-[11px] text-ink-muted">The final HTTPS endpoint, with no redirects.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-auth" className="text-xs font-medium text-ink">
              Authentication
            </Label>
            <select
              id="custom-auth"
              value={authMode}
              onChange={(event) => setAuthMode(event.target.value)}
              className="h-10 w-full rounded-full border border-line bg-surface px-3 text-sm text-ink"
            >
              <option value="none">No authentication</option>
              <option value="api_key">API key (each person connects their own)</option>
              <option value="oauth">OAuth (dynamic client registration)</option>
            </select>
          </div>

          {authMode === "oauth" && (
            <div className="space-y-1.5">
              <Label htmlFor="custom-discovery" className="text-xs font-medium text-ink">
                OAuth discovery URL
              </Label>
              <Input
                id="custom-discovery"
                type="url"
                value={discoveryUrl}
                onChange={(event) => setDiscoveryUrl(event.target.value)}
                placeholder="https://mcp.acme.com/.well-known/oauth-authorization-server"
                required
                className="h-10 rounded-full border-line bg-surface text-sm"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-10 rounded-full border-line text-xs font-medium"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="h-10 rounded-full text-xs font-medium">
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {saving ? "Adding…" : "Add integration"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
