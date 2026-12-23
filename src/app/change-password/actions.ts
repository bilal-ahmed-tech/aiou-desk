"use server";

import { redirect } from "next/navigation";
import { newPasswordSchema } from "@/lib/password";
import { CHANGE_NOTICE } from "@/lib/password-flow";
import { requireUser } from "@/lib/auth";
import { limitError } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export interface ChangePasswordState {
  error: string | null;
}

/** Sets the signed-in person's own password, clears the "must change" flag and ends their other sessions. */
export async function changePassword(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const user = await requireUser();
  const blocked = await limitError("passwordChange", user.id);
  if (blocked) return { error: blocked };
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (typeof password !== "string" || typeof confirm !== "string") return { error: "Enter the new password twice." };
  const parsed = newPasswordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Choose a stronger password." };
  if (password !== confirm) return { error: "The two passwords are not the same." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "same_password") return { error: "Choose a password different from the temporary one." };
    if (code === "weak_password") return { error: "That password is too easy to guess. Try a longer one." };
    return { error: "The password could not be changed. Please try again." };
  }

  const { error: clearError } = await supabase.rpc("clear_must_change_password");
  if (clearError) return { error: "The password was changed but the account is still locked. Sign in again." };

  await supabase.auth.signOut({ scope: "others" });
  await supabase.auth.signOut();
  redirect(`/login?notice=${encodeURIComponent(CHANGE_NOTICE)}`);
}
