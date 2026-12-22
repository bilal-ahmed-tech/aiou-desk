"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { generateTempPassword, TEMP_PASSWORD_HOURS } from "@/lib/password";
import { limitError } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createAuthAdminClient } from "@/lib/supabase/auth-admin";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ userId: z.uuid(), active: z.boolean() });

const memberSchema = z.object({
  fullName: z.string().trim().min(2, "Enter their full name.").max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((v) => z.email().safeParse(v).success, "Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters.").max(72),
});

/**
 * Owner only. Creates an assistant login through the Supabase Auth admin API. The
 * handle_new_user trigger gives them a profile (role assistant, access on), so they
 * appear on the team list straight away.
 */
export async function addTeamMember(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can add team members." });
  const wait = await limitError("teamChange", user.id);
  if (wait) return fail({ code: "P0001", message: wait });
  const parsed = memberSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the details." });
  }
  const d = parsed.data;

  const admin = createAuthAdminClient();
  if (admin === null) {
    return fail({ code: "P0001", message: "Adding members is not set up on this server yet." });
  }

  const { error } = await admin.auth.admin.createUser({
    email: d.email,
    password: d.password,
    email_confirm: true,
    user_metadata: { full_name: d.fullName },
  });
  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "email_exists" || code === "user_already_exists") {
      return fail({ code: "23505", message: "An account with this email already exists." });
    }
    if (/password/i.test(error.message)) {
      return fail({ code: "P0001", message: "That password was refused. Try a longer, less common one." });
    }
    return fail({ code: "P0001", message: "The account could not be created. Please try again." });
  }

  revalidatePath("/team");
  return ok(undefined);
}

/** Owner only. Turns a team member's access on or off. The owner cannot lock themselves out. */
export async function setMemberActive(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change the team." });
  const wait = await limitError("teamChange", user.id);
  if (wait) return fail({ code: "P0001", message: wait });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });
  if (parsed.data.userId === user.id) {
    return fail({ code: "P0001", message: "You cannot turn off your own access." });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ is_active: parsed.data.active })
    .eq("id", parsed.data.userId)
    .eq("role", "assistant")
    .select("id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That team member could not be found." });

  revalidatePath("/team");
  return ok(undefined);
}

/**
 * Owner only. Resets an assistant's password. The database function checks that the caller is the
 * owner and the target is an assistant, flags the account so they must pick their own password, and
 * ends their sessions. Then the temporary password is set through the Auth admin API. It is returned
 * once for the owner to pass on and is never stored.
 */
export async function resetMemberPassword(
  input: unknown,
): Promise<ActionResult<{ password: string; expiresAt: string }>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can reset a password." });
  const wait = await limitError("teamChange", user.id);
  if (wait) return fail({ code: "P0001", message: wait });
  const parsed = z.object({ userId: z.uuid() }).safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });

  const admin = createAuthAdminClient();
  if (admin === null) {
    return fail({ code: "P0001", message: "Password reset is not set up on this server yet." });
  }

  const supabase = await createClient();
  const { data: expiresAt, error } = await supabase.rpc("start_password_reset", {
    p_user: parsed.data.userId,
    p_hours: TEMP_PASSWORD_HOURS,
  });
  if (error) return fail(error);

  const password = generateTempPassword();
  const { error: setError } = await admin.auth.admin.updateUserById(parsed.data.userId, { password });
  if (setError) {
    return fail({ code: "P0001", message: "The password could not be set. Please try again." });
  }

  revalidatePath("/team");
  return ok({ password, expiresAt });
}
