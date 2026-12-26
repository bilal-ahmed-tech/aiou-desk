"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { limitError } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { cleanCode } from "@/lib/two-step";

export interface TwoStepSetup {
  factorId: string;
  /** An SVG picture of the QR code, ready to use as an image address. */
  qr: string;
  /** The same thing as text, for typing into the app by hand. */
  secret: string;
}

/** Starts setting up the authenticator app: makes a secret and a QR code. It is not active until a code is checked. */
export async function startTwoStep(): Promise<ActionResult<TwoStepSetup>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can set this up." });
  const blocked = await limitError("twoStep", user.id);
  if (blocked) return fail({ code: "P0001", message: blocked });

  const supabase = await createClient();
  // A half finished earlier try would block a new one, so clear it first.
  const existing = await supabase.auth.mfa.listFactors();
  for (const f of existing.data?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "AIOU Desk",
    friendlyName: `Owner ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error) return fail({ code: "P0001", message: "Could not start the set-up. Try again in a minute." });
  return ok({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
}

const finishSchema = z.object({ factorId: z.uuid(), code: z.string() });

/** Checks the first code from the app, which switches two-step sign-in on. */
export async function finishTwoStep(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can set this up." });
  const parsed = finishSchema.safeParse(input);
  const code = parsed.success ? cleanCode(parsed.data.code) : null;
  if (!parsed.success || code === null)
    return fail({ code: "P0001", message: "Enter the six digits from your authenticator app." });
  const blocked = await limitError("twoStep", user.id);
  if (blocked) return fail({ code: "P0001", message: blocked });

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: parsed.data.factorId, code });
  if (error) return fail({ code: "P0001", message: "That code is not right, or it has expired. Try the next one." });
  revalidatePath("/settings");
  return ok(undefined);
}

/** Switches two-step sign-in off. The person must have entered a code in this sign-in already. */
export async function stopTwoStep(): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change this." });
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  for (const f of data?.totp ?? []) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
    if (error) return fail({ code: "P0001", message: "Could not switch it off. Try again." });
  }
  revalidatePath("/settings");
  return ok(undefined);
}

/** Signs this account out on every device, this one included. */
export async function signOutEverywhere(): Promise<void> {
  await requireActiveUser();
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}
