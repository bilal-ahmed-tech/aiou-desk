"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import type { Functions } from "@/lib/supabase/types";

const METHODS = PAYMENT_METHODS.map((method) => method.value) as [string, ...string[]];

const paymentSchema = z
  .object({
    admissionId: z.uuid(),
    amount: z.number().int().min(1).max(100_000_000),
    method: z.enum(METHODS),
    paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    note: z.string().trim().max(300),
    paidDirectToAiou: z.boolean(),
  })
  .refine((data) => data.method !== "other" || data.note !== "", {
    message: "Write a note when the method is Other.",
  });

/** Records a payment. The database fills the oldest unpaid fees first and keeps any extra as credit. */
export async function recordPayment(input: unknown): Promise<ActionResult<{ receiptNo: string }>> {
  await requireActiveUser();

  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the payment." });
  }
  const data = parsed.data;

  const args: Functions<"record_payment">["Args"] = {
    p_admission_id: data.admissionId,
    p_amount: data.amount,
    p_method: data.method as Functions<"record_payment">["Args"]["p_method"],
    p_paid_on: data.paidOn,
    p_paid_direct_to_aiou: data.paidDirectToAiou,
  };
  if (data.note !== "") args.p_note = data.note;

  const supabase = await createClient();
  const { data: payment, error } = await supabase.rpc("record_payment", args);
  if (error) return fail(error);

  revalidatePath(`/admissions/${data.admissionId}`);
  revalidatePath("/");
  return ok({ receiptNo: payment.receipt_no ?? "" });
}

const voidSchema = z.object({
  admissionId: z.uuid(),
  paymentId: z.uuid(),
  reason: z.string().trim().min(3, "Give a reason for voiding this payment.").max(300),
});

/** Voids a payment. Only the owner may; the database checks this too. */
export async function voidPayment(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can void a payment." });
  }

  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the reason." });
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", {
    p_payment_id: parsed.data.paymentId,
    p_reason: parsed.data.reason,
  });
  if (error) return fail(error);

  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/");
  return ok(undefined);
}
