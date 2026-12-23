"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { categoryNameError, cleanCategoryName } from "@/components/ledger/category-utils";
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
  revalidatePath("/dashboard");
  return ok(undefined);
}

const voidSchema = z.object({ entryId: z.uuid(), reason: z.string().trim().min(3, "Give a reason.").max(300) });

export async function voidEntry(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can cancel an entry." });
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
  revalidatePath("/dashboard");
  return ok(undefined);
}

// ---------------------------------------------------------------------------
// Category management (owner only). Categories are never deleted; they are
// switched off with is_active so old entries keep their name.
// ---------------------------------------------------------------------------

const kindSchema = z.enum(["income", "expense"]);
const categoryNameSchema = z.string().max(200);
const categoryIdSchema = z.uuid();

function categoryNameProblem(raw: string): string | null {
  return categoryNameError(cleanCategoryName(raw));
}

function duplicateCategory() {
  return { ok: false as const, error: "A category with that name already exists for this type.", kind: "duplicate" as const };
}

export async function addCategory(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change categories." });
  const parsed = z.object({ kind: kindSchema, name: categoryNameSchema }).safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the category." });
  const problem = categoryNameProblem(parsed.data.name);
  if (problem !== null) return fail({ code: "P0001", message: problem });
  const name = cleanCategoryName(parsed.data.name);

  const supabase = await createClient();
  const { error } = await supabase.from("ledger_categories").insert({ kind: parsed.data.kind, name });
  if (error) {
    if (error.code === "23505") return duplicateCategory();
    return fail(error);
  }
  revalidatePath("/ledger");
  return ok(undefined);
}

export async function renameCategory(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change categories." });
  const parsed = z.object({ categoryId: categoryIdSchema, name: categoryNameSchema }).safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the category." });
  const problem = categoryNameProblem(parsed.data.name);
  if (problem !== null) return fail({ code: "P0001", message: problem });
  const name = cleanCategoryName(parsed.data.name);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ledger_categories")
    .update({ name })
    .eq("id", parsed.data.categoryId)
    .select("id");
  if (error) {
    if (error.code === "23505") return duplicateCategory();
    return fail(error);
  }
  if (data.length === 0) return fail({ code: "P0001", message: "That category could not be found." });
  revalidatePath("/ledger");
  return ok(undefined);
}

export async function setCategoryActive(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change categories." });
  const parsed = z.object({ categoryId: categoryIdSchema, active: z.boolean() }).safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ledger_categories")
    .update({ is_active: parsed.data.active })
    .eq("id", parsed.data.categoryId)
    .select("id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That category could not be found." });
  revalidatePath("/ledger");
  return ok(undefined);
}
