import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * True when this person set up two-step sign-in but has only entered the password so far.
 * Asked once per request. A failed lookup counts as "no", so a hiccup in the sign-in service
 * cannot lock the owner out of the whole app; the database rules still apply either way.
 */
export const needsSecondStep = cache(async (): Promise<boolean> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return false;
    return data.nextLevel === "aal2" && data.currentLevel !== "aal2";
  } catch {
    return false;
  }
});

/** A six-digit code as typed: spaces are allowed, anything else is refused. */
export function cleanCode(input: string): string | null {
  const digits = input.replace(/\s/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}
