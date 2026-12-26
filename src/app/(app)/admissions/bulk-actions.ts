"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ admissionIds: z.array(z.uuid()).min(1).max(50) });

export interface BulkResult {
  done: number;
  skipped: number;
}

/**
 * Owner only: marks the listed admissions as checked, one by one with the same rule as the single
 * button. One that is no longer waiting for a check is skipped and counted, never an error.
 */
export async function markManyChecked(input: unknown): Promise<ActionResult<BulkResult>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can mark admissions as checked." });
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Choose between 1 and 50 admissions." });

  const supabase = await createClient();
  let done = 0;
  let skipped = 0;
  for (const id of new Set(parsed.data.admissionIds)) {
    const { error } = await supabase.rpc("mark_checked", { p_admission_id: id });
    if (!error) done += 1;
    else if (error.code === "P0001") skipped += 1;
    else return fail(error);
  }
  revalidatePath("/admissions");
  revalidatePath("/dashboard");
  return ok({ done, skipped });
}
