import { supabase } from "@/api/supabaseClient";

// Sign-in for the pages: the password check, then whether a second factor is
// still owed. Supabase keeps the session itself, so there is no token to hand on.
export async function loginWithMfa(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const failure = new Error(error.message || "Invalid email or password");
    failure.status = error.status;
    throw failure;
  }

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === "aal1" && assurance?.nextLevel === "aal2") {
    return { mfa_required: true };
  }

  return { access_token: data?.session?.access_token };
}
