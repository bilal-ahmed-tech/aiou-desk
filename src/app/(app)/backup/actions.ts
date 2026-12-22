"use server";

import { revalidatePath } from "next/cache";
import { requireActiveUser } from "@/lib/auth";
import { readStudentCsv, type ImportProblem } from "@/lib/import-students";
import { limitError } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_BYTES = 1_000_000;

export interface ImportSummary {
  added: number;
  alreadyThere: number;
  problems: ImportProblem[];
}

/** Adds students from a CSV file. A CNIC that already exists is skipped, never overwritten. */
export async function importStudents(formData: FormData): Promise<ActionResult<ImportSummary>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can import." });
  const wait = await limitError("import", user.id);
  if (wait) return fail({ code: "P0001", message: wait });

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail({ code: "P0001", message: "Choose a CSV file." });
  if (file.size > MAX_FILE_BYTES) return fail({ code: "P0001", message: "The file is larger than 1 MB." });

  const { rows, problems } = readStudentCsv(await file.text());
  if (rows.length === 0) {
    return ok({ added: 0, alreadyThere: 0, problems });
  }

  const supabase = await createClient();
  const existing = await supabase.from("students").select("cnic").in("cnic", rows.map((r) => r.cnic));
  if (existing.error) return fail(existing.error);
  const taken = new Set(existing.data.map((s) => s.cnic));
  const fresh = rows.filter((r) => !taken.has(r.cnic));

  if (fresh.length > 0) {
    const { error } = await supabase.from("students").insert(
      fresh.map((r) => ({ ...r, created_by: user.id })),
    );
    if (error) return fail(error);
  }
  revalidatePath("/students");
  return ok({ added: fresh.length, alreadyThere: rows.length - fresh.length, problems });
}
