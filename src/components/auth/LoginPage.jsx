import { Link } from "@tanstack/react-router";
import { Loader2, Lock, LogIn, Mail } from "lucide-react";
import { useRef, useState } from "react";
import { backend } from "@/api/backend";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { CodeField, useCooldown } from "@/components/auth/MfaParts";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";

// The server holds each new code to an address for a minute, doubling per send, up to ten.
const FIRST_RESEND_SECONDS = 60;
const INVALID_CODE = "That code didn't work. Check it, or get a new one.";

function formatWait(seconds) {
  return seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : `${seconds}s`;
}

// The /login page. ?returnTo= is where the visitor goes after signing in — the
// login gate sends people here with it.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("form");
  const [codeResent, setCodeResent] = useState(false);
  // With email codes on, the page can ask for an email and send a code; the password form is the default.
  const [usePassword, setUsePassword] = useState(true);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useCooldown();
  const sendsTo = useRef({});

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        window.location.href = `/mfa?returnTo=${encodeURIComponent(returnTo)}`;
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Invalid email or password");
      setBusy(false);
    }
  }

  async function sendCode(e) {
    e?.preventDefault();
    if (!email) {
      setError("Enter your email to get a sign-in code");
      return;
    }
    setError("");
    setCodeResent(false);
    setSending(true);
    try {
      const { error: sendError } = await backend.auth.sendLoginCode(email);
      if (sendError) throw sendError;
      setCode("");
      setCodeResent(step === "code");
      setStep("code");
      const sends = sendsTo.current[email] || 0;
      sendsTo.current[email] = sends + 1;
      setCooldown(Math.min(FIRST_RESEND_SECONDS * 2 ** sends, 600));
    } catch {
      setError("We couldn't send the code. Check the address and try again.");
    } finally {
      setSending(false);
    }
  }

  async function verifyCode(value = code) {
    if (busy || value.length < 6) return;
    setError("");
    setCodeResent(false);
    setBusy(true);
    try {
      const { data, error: verifyError } = await backend.auth.verifyOtp({ email, otpCode: value, type: "email" });
      if (verifyError) throw verifyError;
      if (!data?.session) throw new Error(INVALID_CODE);
      window.location.href = returnTo;
    } catch (err) {
      setError(err?.message === "Token has expired or is invalid" ? INVALID_CODE : err.message || INVALID_CODE);
      setBusy(false);
    }
  }

  function backToLogin() {
    setError("");
    setCodeResent(false);
    setStep("form");
  }

  if (step === "code") {
    return (
      <AuthLayout icon={Mail} lead="Check" title="your email" subtitle={<>Enter the 6-digit code we sent to <bdi className="break-words">{email}</bdi>.</>}>
        <AuthError>{error}</AuthError>
        <div className="space-y-4 session-record-block">
          <CodeField id="login-code" value={code} onChange={setCode} onComplete={verifyCode} />
          <Button className="h-12 w-full font-medium" disabled={busy || code.length < 6} onClick={() => verifyCode()}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Signing in..." : "Sign in"}
          </Button>
          <div className="space-y-1 text-center text-sm text-muted-foreground">
            <p>
              Didn't get the code?{" "}
              {cooldown > 0 ? (
                <span>Send a new code in {formatWait(cooldown)}</span>
              ) : (
                <button type="button" disabled={sending} onClick={sendCode} className="font-medium text-foreground hover:underline disabled:opacity-50">
                  Send a new code
                </button>
              )}
            </p>
            <p role="status">{codeResent && "We sent a new code. It can take a minute to arrive."}</p>
          </div>
          <button type="button" onClick={backToLogin} className="block w-full text-center text-sm font-medium text-primary hover:underline">
            Use a different email
          </button>
          <button type="button" onClick={() => { backToLogin(); setUsePassword(true); }} className="block w-full text-center text-sm font-medium text-primary hover:underline">
            Sign in with a password
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (!usePassword) {
    return (
      <AuthLayout icon={LogIn} title="Welcome" subtitle="Sign in with a code sent to your email">
        <AuthError>{error}</AuthError>
        <form onSubmit={sendCode} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
              <Input id="login-email" type="email" autoComplete="username email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-full bg-surface pl-11" required />
            </div>
          </div>
          <SubmitButton busy={sending} busyLabel="Sending...">
            Continue
          </SubmitButton>
          <p className="text-center text-sm text-muted-foreground">
            We'll email you a 6-digit code to sign in. No password needed.
          </p>
          <button type="button" onClick={() => { setError(""); setUsePassword(true); }} className="block w-full text-center text-sm font-medium text-primary hover:underline">
            Sign in with a password
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <AuthLink to="/register" returnTo={returnTo}>
            Create one
          </AuthLink>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={LogIn} lead="Welcome" title="back" subtitle="Log in to your account">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-full bg-surface pl-11" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link to="/forgot-password" search={returnTo !== "/" ? { returnTo } : {}} className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-full bg-surface pl-11" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Logging in...">
          Log in
        </SubmitButton>
        <button type="button" onClick={() => { setError(""); setUsePassword(false); }} className="block w-full text-center text-sm font-medium text-primary hover:underline">
          Email me a sign-in code instead
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          Create one
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
