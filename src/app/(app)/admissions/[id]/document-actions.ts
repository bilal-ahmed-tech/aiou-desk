"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import {
  CATEGORY_VALUES,
  DOCUMENT_TYPES,
  MAX_DOCUMENT_BYTES,
  cleanFileName,
  sniffMime,
} from "@/lib/documents";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/types";

const fieldsSchema = z
  .object({
    /** Present when the upload starts from an admission page. The student page leaves it out. */
    admissionId: z.uuid().optional(),
    studentId: z.uuid(),
    category: z.enum(CATEGORY_VALUES),
    otherName: z.string().trim().max(60),
  })
  .refine((d) => d.category !== "other" || d.otherName !== "", {
    message: 'Type a short name for this document, for example "Domicile".',
  });

/** Uploads a student document to private storage. An earlier file of the same kind is kept as replaced. */
export async function uploadDocument(formData: FormData): Promise<ActionResult> {
  await requireActiveUser();

  const parsed = fieldsSchema.safeParse({
    admissionId: formData.get("admissionId") ?? undefined,
    studentId: formData.get("studentId"),
    category: formData.get("category"),
    otherName: formData.get("otherName") ?? "",
  });
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the document." });
  }
  const d = parsed.data;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail({ code: "P0001", message: "Choose a file." });
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return fail({ code: "P0001", message: "The file must be 5 MB or smaller." });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes);
  if (mime === null) {
    return fail({ code: "P0001", message: "Only JPG, PNG, WebP or PDF files are allowed." });
  }

  const path = `students/${d.studentId}/${d.category}-${crypto.randomUUID()}.${DOCUMENT_TYPES[mime]}`;
  const supabase = await createClient();

  const upload = await supabase.storage.from("documents").upload(path, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (upload.error) return fail(upload.error);

  const { error } = await supabase.rpc("add_document", {
    p_student_id: d.studentId,
    p_category: d.category as Enums<"document_category">,
    p_storage_path: path,
    p_mime_type: mime,
    p_size_bytes: file.size,
    p_original_name: cleanFileName(file.name),
    ...(d.category === "other" ? { p_other_name: d.otherName } : {}),
  });
  if (error) return fail(error);

  if (d.admissionId) revalidatePath(`/admissions/${d.admissionId}`);
  revalidatePath(`/students/${d.studentId}`);
  return ok(undefined);
}

/** A link that opens a document for one minute. The file itself stays private. */
export async function getDocumentUrl(documentId: unknown): Promise<ActionResult<{ url: string }>> {
  await requireActiveUser();
  const id = z.uuid().safeParse(documentId);
  if (!id.success) return fail({ code: "P0001", message: "Document not found." });

  const supabase = await createClient();
  const doc = await supabase.from("documents").select("storage_path").eq("id", id.data).maybeSingle();
  if (doc.error) return fail(doc.error);
  if (doc.data === null) return fail({ code: "P0001", message: "Document not found." });

  const signed = await supabase.storage.from("documents").createSignedUrl(doc.data.storage_path, 60);
  if (signed.error) return fail(signed.error);
  return ok({ url: signed.data.signedUrl });
}
