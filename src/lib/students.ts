import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const STUDENTS_PER_PAGE = 20;

export interface StudentRow {
  id: string;
  fullName: string;
  fatherName: string;
  cnic: string;
  phone: string;
}

export type StudentsResult =
  { ok: true; rows: StudentRow[]; total: number } | { ok: false; error: string };

/**
 * Keeps only letters, digits, spaces, dots and hyphens. The search text goes into a
 * filter string, so anything else (commas, brackets, percent signs) is dropped.
 */
export function cleanSearch(text: string): string {
  return text.replace(/[^\p{L}\p{N} .-]/gu, "").trim().slice(0, 60);
}

export async function searchStudents(query: string, page: number): Promise<StudentsResult> {
  const supabase = await createClient();
  const q = cleanSearch(query);
  const from = (page - 1) * STUDENTS_PER_PAGE;

  let request = supabase
    .from("students")
    .select("id, full_name, father_name, cnic, phone", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + STUDENTS_PER_PAGE - 1);

  if (q !== "") {
    const digits = q.replace(/\D/g, "");
    request =
      digits.length >= 3 && digits.length === q.replace(/[ -]/g, "").length
        ? request.or(`cnic.ilike.%${digits}%,phone.ilike.%${digits}%`)
        : request.or(`full_name.ilike.%${q}%,father_name.ilike.%${q}%`);
  }

  const { data, count, error } = await request;
  if (error) return { ok: false, error: friendlyError(error).message };
  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((s) => ({
      id: s.id,
      fullName: s.full_name,
      fatherName: s.father_name,
      cnic: s.cnic,
      phone: s.phone,
    })),
  };
}
