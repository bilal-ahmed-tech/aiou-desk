"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const date = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.")]);
const schema = z.object({
  session: z.string().regex(/^\d{4}-(spring|autumn)$/, "Choose a valid session."),
  admissionsCloseOn: date,
  feesCloseOn: date,
});

/** Owner only: saves the last dates AIOU announced for a session. An empty date clears it. */
export async function saveDeadlines(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can set these dates." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the dates." });
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_session_deadlines", {
    p_session: d.session,
    p_admissions_close_on: d.admissionsCloseOn === "" ? (null as unknown as string) : d.admissionsCloseOn,
    p_fees_close_on: d.feesCloseOn === "" ? (null as unknown as string) : d.feesCloseOn,
  });
  if (error) return fail(error);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return ok(undefined);
}
