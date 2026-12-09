"use server";

import { z } from "zod";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ admissionId: z.uuid(), paymentId: z.uuid() });

/** Keeps a copy of a printed receipt. Printing the same receipt again raises its print count. */
export async function saveReceiptCopy(input: unknown): Promise<ActionResult<{ printCount: number }>> {
  await requireActiveUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the receipt." });

  const detail = await loadAdmissionDetail(parsed.data.admissionId);
  if (!detail.ok) return fail({ code: "P0001", message: "error" in detail ? detail.error : "Admission not found." });
  const payment = detail.data.payments.find((p) => p.id === parsed.data.paymentId);
  if (payment?.status !== "posted") return fail({ code: "P0001", message: "That payment cannot be printed." });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_voucher_snapshot", {
    p_admission_id: parsed.data.admissionId,
    p_kind: "receipt",
    p_copy: "student",
    p_payment_id: parsed.data.paymentId,
    p_payload: {
      receiptNo: payment.receiptNo,
      amount: payment.amount,
      method: payment.method,
      paidOn: payment.paidOn,
      remaining: detail.data.money.balance,
    },
  });
  if (error) return fail(error);
  return ok({ printCount: data.print_count });
}
