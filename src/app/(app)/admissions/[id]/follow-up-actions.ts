"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

function refresh(admissionId: string) {
  revalidatePath(`/admissions/${admissionId}`);
  revalidatePath("/dashboard");
}

const addSchema = z.object({
  admissionId: z.uuid(),
  note: z.string().trim().min(1, "Write a short note.").max(500, "The note is too long (500 letters at most)."),
  dueOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.")]),
});

/** Adds a note about a call or promise, with an optional date to look at it again. */
export async function addFollowUp(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the note." });
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_follow_up", {
    p_admission_id: d.admissionId,
    p_note: d.note,
    ...(d.dueOn === "" ? {} : { p_due_on: d.dueOn }),
  });
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}

const doneSchema = z.object({ admissionId: z.uuid(), followUpId: z.uuid() });

/** Marks a follow-up as done. It stays in the list as history. */
export async function completeFollowUp(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = doneSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "That follow-up could not be found." });
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_follow_up", { p_follow_up_id: parsed.data.followUpId });
  if (error) return fail(error);
  refresh(parsed.data.admissionId);
  return ok(undefined);
}
