import { Lock, Mail, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { useAppInfo } from "@/components/auth/MfaParts";
import { PasswordRequirements } from "@/components/auth/PasswordPolicy";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { passwordErrorMessage, passwordRules, UNMET_POLICY_MESSAGE } from "@/lib/passwordPolicy";
import { safeReturnTo } from "@/lib/authReturnTo";

/**
 * The /register page: register → email code → verifyOtp. Registration alone does
 * not sign the user in (the account is unverified), so the code step is never skipped.
 */
export function RegisterPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rules = passwordRules(useAppInfo()?.password_policy, password);

  async function register(e) {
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
      const { data, error: signUpError } = await backend.auth.register({ email, password });
      if (signUpError) throw signUpError;
      // An address that already has an account gets no new one: send them to sign in.
      if (data?.user?.identities?.length === 0) {
        setError("That email already has an account. Sign in instead.");
        setBusy(false);
        return;
      }
      // With confirmation off for this project, the account is usable straight away.
      if (data?.session) {
        window.location.href = returnTo;
        return;
      }
      setStep("otp");
    } catch (err) {
      setError(passwordErrorMessage(err, rules, err.message || "Registration failed"));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data, error: verifyError } = await backend.auth.verifyOtp({ email, otpCode, type: "signup" });
      if (verifyError) throw verifyError;
      if (!data?.session) throw new Error("That code didn't work. Check it, or get a new one.");
      window.location.href = returnTo;
    } catch (err) {
      if (/already (been )?(verified|confirmed)/i.test(err?.message ?? "")) setStep("already_verified");
      else setError(err.message || "Invalid verification code");
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      const { error: resendError } = await backend.auth.resendOtp(email);
      if (resendError) throw resendError;
      toast("Code sent", { description: "Check your email for the new code." });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    }
  }

  if (step === "already_verified") {
    return (
      <AuthLayout icon={UserPlus} title="Create your account" subtitle="Sign up to get started">
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{email}</span> is already verified. Sign in to continue.
        </p>
        <AuthLink to="/login" returnTo={returnTo} className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Sign in
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={UserPlus} title="Create your account" subtitle="Sign up to get started">
        <form onSubmit={verify}>
          <p className="mb-4 text-sm text-muted-foreground">
            We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
          </p>
          <AuthError>{error}</AuthError>
          {/* Codes read left-to-right in every language, also on an RTL page. */}
          <div dir="ltr" className="mb-6 flex justify-center">
            <InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS} pasteTransformer={(text) => text.replace(/\D/g, "")} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton busy={busy} busyLabel="Verifying..." disabled={busy || otpCode.length < 6}>
            Verify
          </SubmitButton>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Didn't receive the code?{" "}
            <button type="button" onClick={resend} className="font-medium text-primary hover:underline">
              Resend
            </button>
          </p>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="Create your account" subtitle="Sign up to get started">
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" disabled={busy} aria-describedby={rules.length ? "register-password-requirements" : undefined} required />
          </div>
          <PasswordRequirements id="register-password-requirements" rules={rules} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-confirm">Confirm password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Creating account...">
          Create account
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          Log in
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
