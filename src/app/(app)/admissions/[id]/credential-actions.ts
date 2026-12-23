"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { limitError } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const setSchema = z.object({
  admissionId: z.uuid(),
  studentId: z.uuid(),
  system: z.enum(["lms", "cms"]),
  username: z.string().trim().max(80),
  password: z.string().min(1, "Enter the password.").max(200),
});

/** Saves a student's AIOU portal login. The password goes straight into Supabase Vault. */
export async function saveCredential(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the login." });
  }
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_credential", {
    p_student_id: d.studentId,
    p_system: d.system,
    p_username: d.username,
    p_password: d.password,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${d.admissionId}`);
  return ok(undefined);
}

const revealSchema = z.object({ studentId: z.uuid(), system: z.enum(["lms", "cms"]) });

/** Owner only. Every reveal is written to a log that cannot be changed. */
export async function revealCredential(
  input: unknown,
): Promise<ActionResult<{ username: string; password: string }>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can see a password." });
  }
  const wait = await limitError("revealPassword", user.id);
  if (wait) return fail({ code: "P0001", message: wait });
  const parsed = revealSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reveal_credential", {
    p_student_id: parsed.data.studentId,
    p_system: parsed.data.system,
  });
  if (error) return fail(error);
  const row = data[0];
  if (!row) return fail({ code: "P0001", message: "No password is saved for this student." });
  return ok({ username: row.username, password: row.password });
}

const removeSchema = z.object({
  admissionId: z.uuid(),
  studentId: z.uuid(),
  system: z.enum(["lms", "cms"]),
});

/** Owner only. Deletes the saved login and its encrypted password for good. */
export async function removeCredential(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can remove a password." });
  }
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_credential", {
    p_student_id: parsed.data.studentId,
    p_system: parsed.data.system,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  return ok(undefined);
}
