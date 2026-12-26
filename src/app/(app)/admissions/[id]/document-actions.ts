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
import { limitError } from "@/lib/rate-limit";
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
  const user = await requireActiveUser();
  const wait = await limitError("upload", user.id);
  if (wait) return fail({ code: "P0001", message: wait });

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

const removeSchema = z.object({ documentId: z.uuid() });

/**
 * Takes a wrongly added document off the lists. The record and the stored file are kept, because
 * nothing is ever deleted. Any staff member can do this.
 */
export async function removeDocument(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "That document could not be found." });
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_document", { p_document_id: parsed.data.documentId });
  if (error) return fail(error);
  revalidatePath("/admissions/[id]", "page");
  revalidatePath("/students/[id]", "page");
  return ok(undefined);
}
