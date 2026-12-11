import { createClient } from "@/lib/supabase/server";

/** Signed photo links live for an hour — long enough for a page view, short enough to stay private. */
const PHOTO_URL_TTL_SECONDS = 3600;

/**
 * Latest active photo per student, as signed URLs, for a whole page of students.
 *
 * One `documents` query fetches every photo path for the given students; a single
 * `createSignedUrls` call signs them all. Students without a photo are simply absent
 * from the map, so callers fall back to initials. Any failure returns an empty map —
 * photos are decorative and must never break the page.
 */
export async function getStudentPhotoUrls(studentIds: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (studentIds.length === 0) return urls;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("student_id, storage_path, created_at")
    .in("student_id", studentIds)
    .eq("category", "photo")
    .is("replaced_at", null)
    .order("created_at", { ascending: false });

  if (error) return urls;

  // Rows arrive newest-first, so the first path seen per student is the current photo.
  const pathByStudent = new Map<string, string>();
  for (const row of data) {
    if (!pathByStudent.has(row.student_id)) pathByStudent.set(row.student_id, row.storage_path);
  }
  if (pathByStudent.size === 0) return urls;

  const paths = [...new Set(pathByStudent.values())];
  const { data: signed, error: signError } = await supabase.storage
    .from("documents")
    .createSignedUrls(paths, PHOTO_URL_TTL_SECONDS);

  if (signError) return urls;

  const urlByPath = new Map<string, string>();
  for (const item of signed) {
    if (item.path !== null && item.signedUrl !== null) urlByPath.set(item.path, item.signedUrl);
  }
  for (const [studentId, path] of pathByStudent) {
    const url = urlByPath.get(path);
    if (url !== undefined) urls.set(studentId, url);
  }
  return urls;
}
