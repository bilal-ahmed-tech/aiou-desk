"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, sniffMime } from "@/lib/documents";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const idsSchema = z.object({ admissionId: z.uuid(), paymentId: z.uuid() });

/** Attaches the student's screenshot to a payment. A new image replaces the old link; the old file stays in storage. */
export async function attachPaymentProof(formData: FormData): Promise<ActionResult> {
  await requireActiveUser();
  const ids = idsSchema.safeParse({ admissionId: formData.get("admissionId"), paymentId: formData.get("paymentId") });
  if (!ids.success) return fail({ code: "P0001", message: "Check the payment." });

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail({ code: "P0001", message: "Choose an image." });
  if (file.size > MAX_DOCUMENT_BYTES) return fail({ code: "P0001", message: "The file must be 5 MB or smaller." });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes);
  if (mime === null) return fail({ code: "P0001", message: "Only JPG, PNG, WebP or PDF files are allowed." });

  const supabase = await createClient();
  const payment = await supabase
    .from("payments")
    .select("id")
    .eq("id", ids.data.paymentId)
    .eq("admission_id", ids.data.admissionId)
    .eq("status", "posted")
    .maybeSingle();
  if (payment.error) return fail(payment.error);
  if (payment.data === null) return fail({ code: "P0001", message: "That payment cannot take a proof." });

  const path = `${ids.data.admissionId}/${ids.data.paymentId}-${crypto.randomUUID()}.${DOCUMENT_TYPES[mime]}`;
  const upload = await supabase.storage.from("payment-proofs").upload(path, bytes, { contentType: mime, upsert: false });
  if (upload.error) return fail(upload.error);

  const { error } = await supabase.from("payments").update({ proof_path: path }).eq("id", ids.data.paymentId);
  if (error) return fail(error);
  revalidatePath(`/admissions/${ids.data.admissionId}`);
  return ok(undefined);
}

/** A link that opens a payment proof for one minute. */
export async function getPaymentProofUrl(paymentId: unknown): Promise<ActionResult<{ url: string }>> {
  await requireActiveUser();
  const id = z.uuid().safeParse(paymentId);
  if (!id.success) return fail({ code: "P0001", message: "Payment not found." });

  const supabase = await createClient();
  const row = await supabase.from("payments").select("proof_path").eq("id", id.data).maybeSingle();
  if (row.error) return fail(row.error);
  const proofPath = row.data?.proof_path;
  if (typeof proofPath !== "string") return fail({ code: "P0001", message: "This payment has no proof." });

  const signed = await supabase.storage.from("payment-proofs").createSignedUrl(proofPath, 60);
  if (signed.error) return fail(signed.error);
  return ok({ url: signed.data.signedUrl });
}
