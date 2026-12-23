"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { formatSession } from "@/lib/sessions";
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
export async function recordPayment(input: unknown): Promise<ActionResult<{ receiptNo: string; paymentId: string }>> {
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
  revalidatePath("/dashboard");
  return ok({ receiptNo: payment.receipt_no ?? "", paymentId: payment.id });
}

const moveSchema = z.object({
  paymentId: z.uuid(),
  fromAdmissionId: z.uuid(),
  toAdmissionId: z.uuid(),
});

/** Moves a posted payment to another admission. Owner only; the database checks this too. */
export async function movePayment(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can move a payment." });
  }

  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: "Choose the admission to move this payment to." });
  }
  const d = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("move_payment", {
    p_payment_id: d.paymentId,
    p_to_admission_id: d.toAdmissionId,
  });
  if (error) return fail(error);

  revalidatePath(`/admissions/${d.fromAdmissionId}`);
  revalidatePath(`/admissions/${d.toAdmissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

export interface MoveTarget {
  id: string;
  label: string;
}

const targetsSchema = z.object({
  studentId: z.uuid(),
  currentAdmissionId: z.uuid(),
  query: z.string().trim().max(80),
});

/**
 * Admissions a payment can move to: the same student's other admissions first,
 * then a wider search by student name when a query is given. Cancelled and the
 * current admission are left out.
 */
export async function searchMoveTargets(input: unknown): Promise<ActionResult<{ targets: MoveTarget[] }>> {
  await requireActiveUser();

  const parsed = targetsSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the search." });
  const d = parsed.data;

  const supabase = await createClient();
  const columns = "admission_id, student_id, student_name, programme_name, start_session, status";

  const sameStudent = await supabase
    .from("admission_list")
    .select(columns)
    .eq("student_id", d.studentId)
    .neq("admission_id", d.currentAdmissionId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });
  if (sameStudent.error) return fail(sameStudent.error);

  let found = sameStudent.data;

  if (d.query !== "") {
    const search = await supabase
      .from("admission_list")
      .select(columns)
      .ilike("student_name", `%${d.query}%`)
      .neq("admission_id", d.currentAdmissionId)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(20);
    if (search.error) return fail(search.error);
    const seen = new Set(found.map((row) => row.admission_id));
    found = [...found, ...search.data.filter((row) => !seen.has(row.admission_id))];
  }

  const targets: MoveTarget[] = found
    .filter((row) => row.admission_id !== null)
    .map((row) => ({
      id: row.admission_id as string,
      label: `${row.student_name ?? ""} — ${row.programme_name ?? ""}${row.start_session ? `, ${formatSession(row.start_session)}` : ""}`,
    }));

  return ok({ targets });
}

const voidSchema = z.object({
  admissionId: z.uuid(),
  paymentId: z.uuid(),
  reason: z.string().trim().min(3, "Give a reason for cancelling this payment.").max(300),
});

/** Cancels a payment. Only the owner may; the database checks this too. */
export async function voidPayment(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can cancel a payment." });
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
  revalidatePath("/dashboard");
  return ok(undefined);
}
