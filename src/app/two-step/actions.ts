"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { limitError } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { cleanCode } from "@/lib/two-step";

export interface TwoStepState {
  error: string | null;
}

/** Checks the six-digit code from the authenticator app and finishes signing in. */
export async function verifyTwoStep(_previous: TwoStepState, formData: FormData): Promise<TwoStepState> {
  const user = await requireUser();
  const raw = formData.get("code");
  const code = typeof raw === "string" ? cleanCode(raw) : null;
  if (code === null) return { error: "Enter the six digits from your authenticator app." };

  const blocked = await limitError("twoStep", user.id);
  if (blocked) return { error: blocked };

  const supabase = await createClient();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp[0];
  if (listError || !factor) return { error: "Two-step sign-in is not set up for this account." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: "That code is not right, or it has expired. Wait for the next one and try again." };
  redirect("/dashboard");
}
