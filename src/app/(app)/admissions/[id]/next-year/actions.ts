"use server";

import { revalidatePath } from "next/cache";
import { requireActiveUser } from "@/lib/auth";
import { nextYearSchema } from "@/lib/next-year";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import type { Functions } from "@/lib/supabase/types";

/** Records the fees of the student's next year. Returns how many semesters were added. */
export async function addNextYear(input: unknown): Promise<ActionResult<{ added: number }>> {
  const user = await requireActiveUser();

  const parsed = nextYearSchema.safeParse(input);
  if (!parsed.success) {
    return fail({
      code: "P0001",
      message: parsed.error.issues[0]?.message ?? "Some of the information is not valid.",
    });
  }
  const data = parsed.data;

  // The database refuses this too. Checking here gives a clearer message.
  if (user.role !== "owner" && data.aiouFees !== null) {
    return fail({ code: "42501", message: "Only the owner can enter the AIOU fee." });
  }

  const args: Functions<"add_year_fees">["Args"] = {
    p_admission_id: data.admissionId,
    p_student_fees: data.studentFees,
  };
  if (data.aiouFees !== null) args.p_aiou_fees = data.aiouFees;

  const supabase = await createClient();
  const { data: added, error } = await supabase.rpc("add_year_fees", args);
  if (error) return fail(error);

  revalidatePath("/dashboard");
  return ok({ added });
}
