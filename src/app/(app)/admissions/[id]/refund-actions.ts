"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/types";

const METHODS = PAYMENT_METHODS.map((m) => m.value) as [string, ...string[]];

const refundSchema = z
  .object({
    admissionId: z.uuid(),
    amount: z.number().int().min(1).max(100_000_000),
    method: z.enum(METHODS),
    returnedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    note: z.string().trim().max(300),
  })
  .refine((d) => d.method !== "other" || d.note !== "", { message: "Write a note when the method is Other." });

/** Money returned to the student. Owner only; the database checks that enough was paid. */
export async function recordRefund(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can record money returned." });
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the refund." });
  }
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_refund", {
    p_admission_id: d.admissionId,
    p_amount: d.amount,
    p_method: d.method as Enums<"payment_method">,
    p_returned_on: d.returnedOn,
    ...(d.note === "" ? {} : { p_note: d.note }),
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${d.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

const voidSchema = z.object({
  admissionId: z.uuid(),
  refundId: z.uuid(),
  reason: z.string().trim().min(3, "Give a reason.").max(300),
});

export async function voidRefund(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can cancel a refund." });
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the reason." });
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_refund", {
    p_refund_id: parsed.data.refundId,
    p_reason: parsed.data.reason,
  });
  if (error) return fail(error);
  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}
