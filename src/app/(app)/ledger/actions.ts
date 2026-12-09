"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const entrySchema = z.object({
  kind: z.enum(["income", "expense"]),
  categoryId: z.uuid(),
  amount: z.number().int().min(1).max(100_000_000),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(300),
});

export async function addEntry(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the entry." });
  }
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_ledger_entry", {
    p_kind: d.kind,
    p_category_id: d.categoryId,
    p_amount: d.amount,
    p_entry_date: d.entryDate,
    ...(d.note === "" ? {} : { p_note: d.note }),
  });
  if (error) return fail(error);
  revalidatePath("/ledger");
  revalidatePath("/");
  return ok(undefined);
}

const voidSchema = z.object({ entryId: z.uuid(), reason: z.string().trim().min(3, "Give a reason.").max(300) });

export async function voidEntry(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can void an entry." });
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the reason." });
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_ledger_entry", {
    p_entry_id: parsed.data.entryId,
    p_reason: parsed.data.reason,
  });
  if (error) return fail(error);
  revalidatePath("/ledger");
  revalidatePath("/");
  return ok(undefined);
}
