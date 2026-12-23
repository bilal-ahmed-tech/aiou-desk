"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { newPasswordSchema } from "@/lib/password";
import { RESET_NOTICE } from "@/lib/password-flow";
import { clientIp, limitError } from "@/lib/rate-limit";
import { createAuthAdminClient } from "@/lib/supabase/auth-admin";

export interface RecoverState {
  error: string | null;
}

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  code: z.string().trim().min(8, "Enter the recovery code.").max(24, "Enter the recovery code."),
  password: newPasswordSchema,
  confirm: z.string().max(72),
});

const NOT_RIGHT = "That email or recovery code is not right.";

/**
 * The owner's way back in without email. A single-use recovery code from the printed set, plus the
 * email, lets them choose a new password. The database counts wrong tries and locks the email for
 * 15 minutes after five, and answers the same way for an email that does not exist.
 */
export async function recoverOwner(_prev: RecoverState, formData: FormData): Promise<RecoverState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    code: formData.get("code"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  const d = parsed.data;
  if (d.password !== d.confirm) return { error: "The two passwords are not the same." };

  // The database locks one email after five wrong tries; this also stops guessing across many emails.
  const blocked = await limitError("recoverIp", await clientIp());
  if (blocked) return { error: blocked };

  const admin = createAuthAdminClient();
  if (admin === null) return { error: "Recovery is not set up on this server yet." };

  const { data, error } = await admin.rpc("consume_recovery_code", { p_email: d.email, p_code: d.code });
  const row = data?.[0];
  if (error || !row) return { error: "Recovery did not work. Please try again." };
  if (row.status === "locked") return { error: "Too many wrong tries. Wait 15 minutes and try again." };
  if (row.status !== "ok") return { error: NOT_RIGHT };

  const { error: setError } = await admin.auth.admin.updateUserById(row.user_id, { password: d.password });
  if (setError) {
    return { error: "That password was refused, and the code you used is now spent. Try a different password with another code." };
  }
  await admin.rpc("revoke_user_sessions", { p_user: row.user_id });

  redirect(`/login?notice=${encodeURIComponent(RESET_NOTICE)}`);
}
