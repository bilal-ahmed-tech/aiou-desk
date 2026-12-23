import { cleanFileName, DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, sniffMime } from "@/lib/documents";
import { certificateName, type EducationRow } from "@/lib/education";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Saves a degree's certificate: the file goes to private storage, becomes a
 * student document named after the degree, and is linked to the degree row.
 * Returns a plain message when something fails, or null when it worked.
 */
export async function saveCertificate(
  supabase: Supabase,
  studentId: string,
  educationId: string,
  row: Pick<EducationRow, "level" | "degree_name" | "passing_year">,
  file: File,
): Promise<string | null> {
  if (file.size === 0) return "Choose a certificate file.";
  if (file.size > MAX_DOCUMENT_BYTES) return "The certificate must be 5 MB or smaller.";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes);
  if (mime === null) return "The certificate must be a JPG, PNG, WebP or PDF file.";

  const path = `students/${studentId}/other-${crypto.randomUUID()}.${DOCUMENT_TYPES[mime]}`;
  const upload = await supabase.storage.from("documents").upload(path, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (upload.error) return "The certificate could not be uploaded. Try again.";

  const { data, error } = await supabase.rpc("add_document", {
    p_student_id: studentId,
    p_category: "other",
    p_storage_path: path,
    p_mime_type: mime,
    p_size_bytes: file.size,
    p_original_name: cleanFileName(file.name),
    p_other_name: certificateName(row),
  });
  if (error) return "The certificate could not be saved. Try again.";

  const link = await supabase
    .from("student_education")
    .update({ document_id: data.id })
    .eq("id", educationId);
  if (link.error) return "The certificate was saved but not linked to the degree. Try again.";
  return null;
}
