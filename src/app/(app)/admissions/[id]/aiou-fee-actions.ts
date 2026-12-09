"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  admissionId: z.uuid(),
  feeItemId: z.uuid(),
  aiouFee: z.number().int().min(0).max(100_000_000),
});

/** Sets the AIOU fee of one semester and marks it confirmed. Owner only. */
export async function confirmAiouFee(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can confirm the AIOU fee." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Enter a whole number." });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("semester_costs")
    .update({ aiou_fee: parsed.data.aiouFee, aiou_fee_confirmed: true })
    .eq("fee_item_id", parsed.data.feeItemId)
    .select("fee_item_id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That fee could not be found." });

  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/");
  return ok(undefined);
}
