"use server";

import { createClient as createAnonClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { supabaseEnv } from "@/lib/env";
import { generateRecoveryCodes } from "@/lib/password";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createAuthAdminClient } from "@/lib/supabase/auth-admin";

/**
 * Owner only. Makes a fresh set of 8 single-use recovery codes and cancels the old set. The owner
 * types their current password first, so a stolen open session cannot mint codes. The codes are
 * returned once and stored only as hashes.
 */
export async function makeRecoveryCodes(input: unknown): Promise<ActionResult<{ codes: string[] }>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can do this." });
  const parsed = z.object({ currentPassword: z.string().min(1, "Enter your current password.").max(72) }).safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the request." });

  const admin = createAuthAdminClient();
  if (admin === null) return fail({ code: "P0001", message: "Recovery codes are not set up on this server yet." });

  // Check the password with a throwaway client so this session and its cookies are left alone.
  const { url, publishableKey } = supabaseEnv();
  const checker = createAnonClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: passwordError } = await checker.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (passwordError) return fail({ code: "P0001", message: "That is not your current password." });

  const codes = generateRecoveryCodes(8);
  const { error } = await admin.rpc("replace_recovery_codes", { p_user: user.id, p_codes: codes });
  if (error) return fail({ code: "P0001", message: "The codes could not be saved. Please try again." });
  return ok({ codes });
}
