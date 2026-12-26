import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * True when this person set up two-step sign-in but has only entered the password so far.
 * Asked once per request, and with no extra call once the code was entered. A failed lookup counts as "no", so a hiccup in the sign-in service
 * cannot lock the owner out of the whole app; the database rules still apply either way.
 */
export const needsSecondStep = cache(async (): Promise<boolean> => {
  try {
    const supabase = await createClient();
    // The checked sign-in token says whether the code was already entered (aal2). Only when it was
    // not do we ask the sign-in service whether this person has set the second step up.
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims || claims.claims.aal === "aal2") return false;
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return false;
    return data.totp.length > 0;
  } catch {
    return false;
  }
});

/** A six-digit code as typed: spaces are allowed, anything else is refused. */
export function cleanCode(input: string): string | null {
  const digits = input.replace(/\s/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}
