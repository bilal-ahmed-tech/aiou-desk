"use server";

import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { buildStatement } from "@/lib/voucher";

const schema = z.object({
  admissionId: z.uuid(),
  officeCopy: z.boolean(),
});

/**
 * Keeps a copy of what is being printed. The amounts are read from the database again here,
 * so a copy always matches the books, whatever the screen showed.
 */
export async function saveStatementCopy(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the statement." });

  const detail = await loadAdmissionDetail(parsed.data.admissionId);
  if (!detail.ok) {
    return fail({ code: "P0001", message: "error" in detail ? detail.error : "Admission not found." });
  }
  const statement = buildStatement(detail.data, { officeCopy: parsed.data.officeCopy });

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_voucher_snapshot", {
    p_admission_id: parsed.data.admissionId,
    p_kind: "statement",
    p_copy: parsed.data.officeCopy ? "office" : "student",
    p_payload: JSON.parse(JSON.stringify(statement)) as never,
  });
  if (error) return fail(error);
  return ok(undefined);
}
