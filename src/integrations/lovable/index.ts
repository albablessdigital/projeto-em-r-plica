// Login com Google pelo Lovable Cloud (mesmo modelo que o Lovable gera).
import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { supabase } from "../supabase/client";

const lovableAuth = createLovableAuth();

export async function signInWithGoogle(redirectUri?: string) {
  const result = await lovableAuth.signInWithOAuth("google", {
    redirect_uri: redirectUri ?? window.location.origin,
  });
  if (result.redirected) return { error: null as Error | null };
  if (result.error) return { error: result.error };
  const { error } = await supabase.auth.setSession(result.tokens);
  return { error: (error as Error | null) ?? null };
}
