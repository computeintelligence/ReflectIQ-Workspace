import { Link } from "@tanstack/react-router";
import { AlertTriangle, Lock } from "lucide-react";
import { useState } from "react";
import { backend } from "@/api/backend";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { useAppInfo } from "@/components/auth/MfaParts";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { BreachedPasswordNote, PasswordRequirements } from "@/components/auth/PasswordPolicy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { passwordErrorMessage, passwordRules, UNMET_POLICY_MESSAGE } from "@/lib/passwordPolicy";

// The /reset-password page; the reset email links here with ?token_hash=.
export function ResetPasswordPage() {
  // Supabase's reset email links here with ?token_hash=…; read raw, because the router's
  // search parser would turn an all-digit token into a number.
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token_hash") || params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [breachedNote, setBreachedNote] = useState(false);
  const rules = passwordRules(useAppInfo()?.password_policy, password);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!rules.every((rule) => rule.met)) {
      setError(UNMET_POLICY_MESSAGE);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const result = await backend.auth.resetPassword({ resetToken: token, newPassword: password });
      if (result?.password_breached) {
        setBreachedNote(true);
        setBusy(false);
        return;
      }
      window.location.href = "/login";
    } catch (err) {
      setError(passwordErrorMessage(err, rules, "Failed to reset password"));
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout
        icon={AlertTriangle}
        lead="Invalid"
        title="reset link"
        subtitle="This password reset link is missing or invalid"
        footer={
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Request a new link
          </Link>
        }
      >
        <p className="text-center text-sm text-foreground">The link you used appears to be incomplete. Please request a new password reset email.</p>
      </AuthLayout>
    );
  }
  if (breachedNote) {
    return (
      <AuthLayout icon={Lock} lead="Password" title="updated" subtitle="You can sign in with your new password">
        <BreachedPasswordNote />
        <Button className="h-12 w-full font-medium" onClick={() => { window.location.href = "/login"; }}>
          Continue to sign in
        </Button>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout icon={Lock} lead="New" title="password" subtitle="Enter your new password below">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password">New password</Label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input id="reset-password" type="password" autoComplete="new-password" autoFocus placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-full bg-surface pl-11" aria-describedby={rules.length ? "reset-password-requirements" : undefined} required />
          </div>
          <PasswordRequirements id="reset-password-requirements" rules={rules} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Confirm password</Label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 rounded-full bg-surface pl-11" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Resetting...">
          Reset password
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}