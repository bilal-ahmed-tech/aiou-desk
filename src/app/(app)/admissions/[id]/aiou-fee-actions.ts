"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, sniffMime, type DocumentMime } from "@/lib/documents";
import { fail, ok, type ActionResult } from "@/lib/result";
import { todayInPakistan } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  admissionId: z.uuid(),
  feeItemId: z.uuid(),
  aiouFee: z.number().int().min(0).max(100_000_000),
});

/** Sets the AIOU fee of one semester and marks it confirmed. Owner only. */
export async function confirmAiouFee(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can confirm the AIOU fee." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Enter a whole number." });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("semester_costs")
    .update({ aiou_fee: parsed.data.aiouFee, aiou_fee_confirmed: true })
    .eq("fee_item_id", parsed.data.feeItemId)
    .select("fee_item_id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That fee could not be found." });

  revalidatePath(`/admissions/${parsed.data.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

const markSchema = z.object({
  admissionId: z.uuid(),
  feeItemId: z.uuid(),
  paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  challanNo: z.string().trim().max(80),
});

/**
 * Marks the AIOU fee of one semester as paid: date, challan number (optional)
 * and a challan screenshot (optional, kept in the private aiou-proofs bucket).
 * Owner only; the database checks this too.
 */
export async function markAiouFeePaid(formData: FormData): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can mark an AIOU fee as paid." });

  const parsed = markSchema.safeParse({
    admissionId: formData.get("admissionId"),
    feeItemId: formData.get("feeItemId"),
    paidOn: formData.get("paidOn"),
    challanNo: formData.get("challanNo") ?? "",
  });
  if (!parsed.success) return fail({ code: "P0001", message: "Check the payment details." });
  const d = parsed.data;

  const today = todayInPakistan(new Date());
  if (d.paidOn > today) return fail({ code: "P0001", message: "The paid date cannot be in the future." });

  const file = formData.get("file");
  let proofPath: string | null = null;
  let mime: DocumentMime | null = null;
  let bytes: Uint8Array | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_DOCUMENT_BYTES) {
      return fail({ code: "P0001", message: "The file must be 5 MB or smaller." });
    }
    bytes = new Uint8Array(await file.arrayBuffer());
    mime = sniffMime(bytes);
    if (mime === null) {
      return fail({ code: "P0001", message: "Only JPG, PNG, WebP or PDF files are allowed." });
    }
    proofPath = `${d.admissionId}/${d.feeItemId}-${crypto.randomUUID()}.${DOCUMENT_TYPES[mime]}`;
  }

  const supabase = await createClient();

  // The fee must belong to this admission.
  const item = await supabase
    .from("fee_items")
    .select("id")
    .eq("id", d.feeItemId)
    .eq("admission_id", d.admissionId)
    .maybeSingle();
  if (item.error) return fail(item.error);
  if (item.data === null) return fail({ code: "P0001", message: "That fee could not be found." });

  if (proofPath !== null && bytes !== null && mime !== null) {
    const upload = await supabase.storage.from("aiou-proofs").upload(proofPath, bytes, {
      contentType: mime,
      upsert: false,
    });
    if (upload.error) return fail(upload.error);
  }

  const update: {
    aiou_paid_on: string;
    aiou_challan_no: string | null;
    aiou_proof_path?: string;
  } = {
    aiou_paid_on: d.paidOn,
    aiou_challan_no: d.challanNo === "" ? null : d.challanNo,
  };
  // A new screenshot replaces the link; without one the old proof stays.
  if (proofPath !== null) update.aiou_proof_path = proofPath;

  const { data, error } = await supabase
    .from("semester_costs")
    .update(update)
    .eq("fee_item_id", d.feeItemId)
    .select("fee_item_id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That fee could not be found." });

  revalidatePath(`/admissions/${d.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

const clearSchema = z.object({ admissionId: z.uuid(), feeItemId: z.uuid() });

/** Clears the "AIOU fee paid" mark, challan number and proof link. Owner only. */
export async function clearAiouFeePaid(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change the AIOU fee." });
  const parsed = clearSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the fee." });
  const d = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("semester_costs")
    .update({ aiou_paid_on: null, aiou_challan_no: null, aiou_proof_path: null })
    .eq("fee_item_id", d.feeItemId)
    .select("fee_item_id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That fee could not be found." });

  revalidatePath(`/admissions/${d.admissionId}`);
  revalidatePath("/dashboard");
  return ok(undefined);
}

/** A link that opens an AIOU challan proof for one minute. Owner only. */
export async function getAiouProofUrl(feeItemId: unknown): Promise<ActionResult<{ url: string }>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can see the AIOU fee." });
  const id = z.uuid().safeParse(feeItemId);
  if (!id.success) return fail({ code: "P0001", message: "Fee not found." });

  const supabase = await createClient();
  const row = await supabase.from("semester_costs").select("aiou_proof_path").eq("fee_item_id", id.data).maybeSingle();
  if (row.error) return fail(row.error);
  const proofPath = row.data?.aiou_proof_path;
  if (typeof proofPath !== "string") return fail({ code: "P0001", message: "This fee has no proof." });

  const signed = await supabase.storage.from("aiou-proofs").createSignedUrl(proofPath, 60);
  if (signed.error) return fail(signed.error);
  return ok({ url: signed.data.signedUrl });
}
