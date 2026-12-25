import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";

// Building blocks shared by the auth pages.

// The app's sign-in settings. Supabase is the only identity provider, so these
// are the app's own choices rather than a platform lookup: passwords and emailed
// codes are on, and a social provider appears once one is configured.
const APP_INFO = {
  password_policy: {
    min_length: 8,
    max_length: 72,
    require_uppercase: false,
    require_lowercase: false,
    require_digit: false,
    require_symbol: false,
  },
  auth_config: {
    enable_username_password: true,
    enable_email_code_login: true,
    enable_google_login: false,
  },
};

export function useAppInfo() {
  return APP_INFO;
}

// A whole page holding one card. Pages return <MfaScreen> in place of their own layout
// instead of nesting a card inside a card.
export function MfaScreen({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md bg-card rounded-2xl shadow-sm border border-border p-8">{children}</div>
    </div>
  );
}

export function MfaHeader({ title, description }) {
  return (
    <div className="flex flex-col items-center text-center mb-6">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4">
        <ShieldCheck className="w-7 h-7 text-primary-foreground" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground min-h-[2rem]">{title}</h1>
      {description && <p className="text-muted-foreground mt-2">{description}</p>}
    </div>
  );
}

// Six digits. Any change that leaves six digits — a paste over a full code included —
// and the Enter key both call onComplete with the code as it stands.
export function CodeField({ id, label = "Enter the 6-digit code", value, onChange, onComplete, hasError = false }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="block text-center font-normal text-muted-foreground">{label}</Label>
      {/* Codes read left-to-right in every language, also on an RTL page. */}
      <div dir="ltr">
        <InputOTP id={id} maxLength={6} pattern={REGEXP_ONLY_DIGITS} pasteTransformer={(text) => text.replace(/\D/g, "")} value={value} autoFocus autoComplete="one-time-code" containerClassName="justify-center"
          onChange={(next) => { onChange(next); if (next.length === 6) onComplete?.(next); }}
          onKeyDown={(e) => { if (e.key === "Enter" && onComplete) { e.preventDefault(); onComplete(value); } }}>
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot key={index} index={index} className={hasError ? "bg-background text-foreground border-destructive" : "bg-background text-foreground"} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>
    </div>
  );
}

export function ResendLine({ cooldown, disabled, onResend, error }) {
  return (
    <div className="space-y-1 text-center">
      <p className="text-sm text-muted-foreground">
        Didn't receive a code?{" "}
        {cooldown > 0 ? (
          <span>Resend in {formatWait(cooldown)}</span>
        ) : (
          <button type="button" disabled={disabled} onClick={onResend} className="font-semibold text-foreground hover:underline disabled:opacity-50">
            Resend
          </button>
        )}
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function MfaNotice({ error }) {
  if (!error) return null;
  return (
    <div role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
      {error}
    </div>
  );
}

export function formatWait(seconds) {
  return seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : `${seconds}s`;
}

// A resend cooldown that ticks down once a second.
export function useCooldown() {
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => setCooldown((value) => (value <= 1 ? 0 : value - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);
  return [cooldown, setCooldown];
}
