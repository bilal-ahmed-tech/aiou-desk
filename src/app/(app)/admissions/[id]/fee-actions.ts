"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const feeSchema = z.object({
  admissionId: z.uuid(),
  feeItemId: z.uuid(),
  studentFee: z.number().int().min(0).max(100_000_000),
});

/** The owner changes what the student pays for one fee. The database refuses to go below what is paid. */
export async function updateFee(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change a fee." });
  const parsed = feeSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Enter the fee as a whole number." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_fee_item", {
    p_fee_item_id: parsed.data.feeItemId,
    p_student_fee: parsed.data.studentFee,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

const discountSchema = z.object({
  admissionId: z.uuid(),
  type: z.enum(["none", "fixed", "percent"]),
  value: z.number().int().min(0).max(100_000_000),
});

/** The owner sets or clears the discount. */
export async function updateDiscount(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change the discount." });
  const parsed = discountSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Enter the discount as a whole number." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_discount", {
    p_admission_id: parsed.data.admissionId,
    p_type: parsed.data.type === "none" ? "" : parsed.data.type,
    p_value: parsed.data.type === "none" ? 0 : parsed.data.value,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

const dueDateSchema = z.object({
  admissionId: z.uuid(),
  feeItemId: z.uuid(),
  dueDate: z.iso.date().nullable(),
});

/** Anyone on the team sets or clears the date a student promised to pay the rest by. */
export async function setFeeDueDate(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = dueDateSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Pick a valid date." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_fee_due_date", {
    p_fee_item_id: parsed.data.feeItemId,
    p_due_date: parsed.data.dueDate as string,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}
