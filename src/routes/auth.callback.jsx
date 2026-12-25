import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/api/supabaseClient";
import { AuthError } from "@/components/auth/parts";
import { safeReturnTo } from "@/lib/authReturnTo";

// Where Supabase sends a visitor back after a social sign-in or an email link.
// supabase-js exchanges the code in the URL for a session on load, so this page
// waits for that session and then hands the visitor on to where they were going.
export const Route = createFileRoute("/auth/callback")({ ssr: false, component: AuthCallback });

function AuthCallback() {
  const [error, setError] = useState("");

  useEffect(() => {
    const returnTo = safeReturnTo();
    let cancelled = false;

    (async () => {
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
          if (!cancelled) window.location.replace(returnTo);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (!cancelled) setError("We couldn't finish signing you in. Try again.");
    })();

    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        {error ? (
          <>
            <AuthError>{error}</AuthError>
            <a href="/login" className="text-sm font-medium text-primary hover:underline">
              Back to sign in
            </a>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto mb-4 h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">Signing you in…</p>
          </>
        )}
      </div>
    </div>
  );
}
