"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import type { Enums, Functions } from "@/lib/supabase/types";

function refresh(admissionId: string) {
  revalidatePath(`/admissions/${admissionId}`);
  revalidatePath("/dashboard");
}

function invalid(error: z.ZodError): ActionResult {
  return fail({ code: "P0001", message: error.issues[0]?.message ?? "Check the information." });
}

const statusSchema = z
  .object({
    admissionId: z.uuid(),
    status: z.enum(["advance", "in_process", "confirmed", "cancelled"]),
    cancelReason: z.enum(["rejected_by_aiou", "student_left", "changed_programme", "entered_by_mistake", "other"]).nullable(),
    cancelNote: z.string().trim().max(300),
  })
  .refine((d) => d.status !== "cancelled" || d.cancelReason !== null, {
    message: "Choose a reason for cancelling.",
  });

/** Moves an admission to another status. "Objection" is set by adding an objection instead. */
export async function changeStatus(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;

  const args: Functions<"set_admission_status">["Args"] = {
    p_admission_id: d.admissionId,
    p_status: d.status,
  };
  if (d.status === "cancelled" && d.cancelReason !== null) {
    args.p_cancel_reason = d.cancelReason as Enums<"cancel_reason">;
    if (d.cancelNote !== "") args.p_cancel_note = d.cancelNote;
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_admission_status", args);
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}

const objectionSchema = z.object({
  admissionId: z.uuid(),
  note: z.string().trim().min(1, "Write what AIOU objected to.").max(500),
  objectedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function addObjection(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = objectionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_objection", {
    p_admission_id: d.admissionId,
    p_note: d.note,
    p_objected_on: d.objectedOn,
  });
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}

const resolveSchema = z.object({
  admissionId: z.uuid(),
  objectionId: z.uuid(),
  resolution: z.enum(["fixed", "not_fixed"]),
  note: z.string().trim().min(3, "Write a short note on how it ended.").max(500),
});

export async function resolveObjection(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = resolveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_objection", {
    p_objection_id: parsed.data.objectionId,
    p_resolution: parsed.data.resolution,
    p_note: parsed.data.note,
  });
  if (error) return fail(error);
  refresh(parsed.data.admissionId);
  return ok(undefined);
}

const checkSchema = z.object({
  admissionId: z.uuid(),
  action: z.enum(["ask", "clear", "done"]),
});

/** ask: flag for a check. clear: remove the flag. done: mark checked (owner only). */
export async function updateCheck(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  const parsed = checkSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (d.action === "done" && user.role !== "owner") {
    return fail({ code: "42501", message: "Only the owner can mark an admission as checked." });
  }
  const supabase = await createClient();
  const { error } =
    d.action === "done"
      ? await supabase.rpc("mark_checked", { p_admission_id: d.admissionId })
      : await supabase.rpc("set_needs_check", {
          p_admission_id: d.admissionId,
          p_needs_check: d.action === "ask",
        });
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}

const extraSchema = z.object({
  admissionId: z.uuid(),
  description: z.string().trim().min(1, "Write what the fee is for.").max(120),
  studentFee: z.number().int().min(0).max(100_000_000),
  aiouFee: z.number().int().min(0).max(100_000_000).nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

export async function addExtraFee(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  const parsed = extraSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (user.role !== "owner" && d.aiouFee !== null) {
    return fail({ code: "42501", message: "Only the owner can enter the AIOU fee." });
  }
  const args: Functions<"add_extra_fee">["Args"] = {
    p_admission_id: d.admissionId,
    p_description: d.description,
    p_student_fee: d.studentFee,
  };
  if (d.aiouFee !== null) args.p_aiou_fee = d.aiouFee;
  if (d.dueDate !== null) args.p_due_date = d.dueDate;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_extra_fee", args);
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}
