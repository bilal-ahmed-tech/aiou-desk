import type { StudentAdmissionSummary } from "@/lib/student-admissions";
import { createClient } from "@/lib/supabase/server";

/** A student's admissions, newest first. Returns an empty list if they cannot be read. */
export async function getStudentHistory(studentId: string): Promise<StudentAdmissionSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("admission_list")
    .select("admission_id, programme_code, programme_name, status, balance_due, credit")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  return (data ?? []).flatMap((row) =>
    row.admission_id === null || row.status === null
      ? []
      : [
          {
            admissionId: row.admission_id,
            programmeCode: row.programme_code ?? "",
            programmeName: row.programme_name ?? "",
            status: row.status,
            balanceDue: Number(row.balance_due ?? 0),
            credit: Number(row.credit ?? 0),
          },
        ],
  );
}
