import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/api/supabaseClient";
import { AuthError } from "@/components/auth/parts";
import { CodeField, MfaHeader, MfaScreen } from "@/components/auth/MfaParts";
import { Button } from "@/components/ui/button";
import { safeReturnTo } from "@/lib/authReturnTo";

// The /mfa page: an authenticator-app (TOTP) second factor, managed with Supabase's
// own MFA API. Opened after a sign-in that still owes a code, it asks for it;
// opened directly it is the two-factor settings page.
export function MfaPage() {
  const returnTo = safeReturnTo();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState([]);
  const [needsChallenge, setNeedsChallenge] = useState(false);
  const [enrollment, setEnrollment] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const { data } = await supabase.auth.mfa.listFactors();
    const verified = (data?.totp || []).filter((factor) => factor.status === "verified");
    setFactors(verified);
    setNeedsChallenge(assurance?.currentLevel === "aal1" && assurance?.nextLevel === "aal2");
    setLoading(false);
  }

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(() => { refresh(); });
    refresh();
    return () => listener?.subscription?.unsubscribe();
  }, []);

  async function startEnrollment() {
    setError("");
    setBusy(true);
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp" });
      if (enrollError) throw enrollError;
      setEnrollment({ factorId: data.id, qr: data.totp?.qr_code, secret: data.totp?.secret });
      setCode("");
    } catch (err) {
      setError(err.message || "We couldn't start setting up your authenticator.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm(codeValue = code) {
    const factorId = enrollment?.factorId || factors[0]?.id;
    if (!factorId || codeValue.length < 6) return;
    setError("");
    setBusy(true);
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code: codeValue });
      if (verifyError) throw verifyError;
      setEnrollment(null);
      setCode("");
      await refresh();
      if (returnTo && returnTo !== "/mfa") window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "That code didn't work. Try the next one.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(factorId) {
    setError("");
    setBusy(true);
    try {
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId });
      if (removeError) throw removeError;
      await refresh();
    } catch (err) {
      setError(err.message || "We couldn't remove that method.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <MfaScreen>
        <div className="flex justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
        </div>
      </MfaScreen>
    );
  }

  // A sign-in that still owes its code: ask for it before anything else.
  if (needsChallenge && !enrollment) {
    return (
      <MfaScreen>
        <MfaHeader title="Two-step verification" description="Enter the code from your authenticator app." />
        <AuthError>{error}</AuthError>
        <div className="space-y-4 session-record-block">
          <CodeField id="mfa-code" value={code} onChange={setCode} onComplete={confirm} />
          <Button className="h-12 w-full font-medium" disabled={busy || code.length < 6} onClick={() => confirm()}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Checking..." : "Continue"}
          </Button>
          <button type="button" onClick={() => supabase.auth.signOut().then(() => navigate({ to: "/login" }))} className="block w-full text-center text-sm font-medium text-primary hover:underline">
            Sign in with a different account
          </button>
        </div>
      </MfaScreen>
    );
  }

  if (enrollment) {
    return (
      <MfaScreen>
        <MfaHeader title="Set up your authenticator" description="Scan the code in your authenticator app, then enter the six digits it shows." />
        <AuthError>{error}</AuthError>
        {enrollment.qr ? (
          <img src={enrollment.qr} alt="Authenticator setup QR code" className="mx-auto mb-4 h-44 w-44 rounded-2xl bg-white p-2" />
        ) : null}
        {enrollment.secret ? (
          <p className="mb-4 break-all rounded-2xl bg-muted p-3 text-center text-xs text-muted-foreground">
            Or type this key: <span className="font-mono text-foreground">{enrollment.secret}</span>
          </p>
        ) : null}
        <div className="space-y-4 session-record-block">
          <CodeField id="mfa-enroll-code" value={code} onChange={setCode} onComplete={confirm} />
          <Button className="h-12 w-full font-medium" disabled={busy || code.length < 6} onClick={() => confirm()}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Checking..." : "Turn on two-step verification"}
          </Button>
          <button type="button" onClick={() => setEnrollment(null)} className="block w-full text-center text-sm font-medium text-primary hover:underline">
            Cancel
          </button>
        </div>
      </MfaScreen>
    );
  }

  return (
    <MfaScreen>
      <MfaHeader title="Two-step verification" description="Protect your account with an authenticator app." />
      <AuthError>{error}</AuthError>
      {factors.length ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
            <ShieldCheck className="h-5 w-5 text-primary" strokeWidth={1.6} aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Authenticator app</p>
              <p className="text-xs text-muted-foreground">Turned on</p>
            </div>
          </div>
          <Button variant="outline" className="h-12 w-full font-medium" disabled={busy} onClick={() => remove(factors[0].id)}>
            Turn off two-step verification
          </Button>
        </div>
      ) : (
        <Button className="h-12 w-full font-medium" disabled={busy} onClick={startEnrollment}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          Set up an authenticator app
        </Button>
      )}
      <button type="button" onClick={() => navigate({ to: returnTo === "/mfa" ? "/" : returnTo })} className="mt-6 block w-full text-center text-sm font-medium text-primary hover:underline">
        Back to the app
      </button>
    </MfaScreen>
  );
}
