"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { checkEducation, EDUCATION_LEVELS, type EducationFields } from "@/lib/education";
import { saveCertificate } from "@/lib/education-server";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const fieldsSchema = z.object({
  studentId: z.uuid(),
  educationId: z.uuid().optional(),
  level: z.enum(EDUCATION_LEVELS.map((l) => l.value) as [string, ...string[]]),
  degreeName: z.string().max(200),
  institute: z.string().max(400),
  rollNo: z.string().max(200),
  passingYear: z.string().max(10),
  obtainedMarks: z.string().max(20),
  totalMarks: z.string().max(20),
  grade: z.string().max(200),
});

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * Adds a degree to a student, or changes one when educationId is given. A
 * certificate file, if sent, is saved and linked to the degree.
 */
export async function saveEducation(formData: FormData): Promise<ActionResult> {
  await requireActiveUser();

  const parsed = fieldsSchema.safeParse({
    studentId: text(formData, "studentId"),
    educationId: text(formData, "educationId") || undefined,
    level: text(formData, "level"),
    degreeName: text(formData, "degreeName"),
    institute: text(formData, "institute"),
    rollNo: text(formData, "rollNo"),
    passingYear: text(formData, "passingYear"),
    obtainedMarks: text(formData, "obtainedMarks"),
    totalMarks: text(formData, "totalMarks"),
    grade: text(formData, "grade"),
  });
  if (!parsed.success) return fail({ code: "P0001", message: "Check the degree details." });
  const { studentId, educationId, ...fields } = parsed.data;

  const checked = checkEducation(fields as EducationFields, new Date().getFullYear());
  if (!checked.ok) {
    const first = Object.values(checked.errors)[0];
    return fail({ code: "P0001", message: first ?? "Check the degree details." });
  }

  const supabase = await createClient();
  let id = educationId;
  if (id === undefined) {
    const { data, error } = await supabase
      .from("student_education")
      .insert({ student_id: studentId, ...checked.row })
      .select("id")
      .single();
    if (error) return fail(error);
    id = data.id;
  } else {
    const { error } = await supabase
      .from("student_education")
      .update(checked.row)
      .eq("id", id)
      .eq("student_id", studentId);
    if (error) return fail(error);
  }

  const file = formData.get("certificate");
  if (file instanceof File && file.size > 0) {
    const problem = await saveCertificate(supabase, studentId, id, checked.row, file);
    if (problem !== null) {
      revalidatePath(`/students/${studentId}`);
      return fail({
        code: "P0001",
        message: `The degree was saved, but the certificate was not: ${problem}`,
      });
    }
  }

  revalidatePath(`/students/${studentId}`);
  return ok(undefined);
}

const removeSchema = z.object({ studentId: z.uuid(), educationId: z.uuid() });

/** Removes a degree from the list. Its certificate stays in the student's documents. */
export async function removeEducation(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });
  const supabase = await createClient();
  const { error } = await supabase
    .from("student_education")
    .delete()
    .eq("id", parsed.data.educationId)
    .eq("student_id", parsed.data.studentId);
  if (error) return fail(error);
  revalidatePath(`/students/${parsed.data.studentId}`);
  return ok(undefined);
}
