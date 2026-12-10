"use server";

import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { buildVoucher } from "@/lib/voucher";

const schema = z.object({
  admissionId: z.uuid(),
  options: z.object({
    student: z.boolean(),
    programme: z.boolean(),
    fees: z.boolean(),
    pendingOnly: z.boolean(),
    payments: z.boolean(),
    totals: z.boolean(),
    date: z.boolean(),
    paidTo: z.boolean(),
    paidToName: z.string().trim().max(80),
    officeCopy: z.boolean(),
  }),
});

/**
 * Keeps a copy of what is being printed. The amounts are read from the database again here,
 * so a copy always matches the books, whatever the screen showed.
 */
export async function saveVoucherCopy(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the voucher options." });

  const detail = await loadAdmissionDetail(parsed.data.admissionId);
  if (!detail.ok) {
    return fail({ code: "P0001", message: "error" in detail ? detail.error : "Admission not found." });
  }
  const voucher = buildVoucher(detail.data, parsed.data.options);

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_voucher_snapshot", {
    p_admission_id: parsed.data.admissionId,
    p_kind: "fee_voucher",
    p_copy: parsed.data.options.officeCopy ? "office" : "student",
    p_payload: JSON.parse(JSON.stringify(voucher)) as never,
  });
  if (error) return fail(error);
  return ok(undefined);
}
