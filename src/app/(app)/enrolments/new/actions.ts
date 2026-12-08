"use server";

import { getProgramme } from "@/data/programmes";
import { requireActiveUser } from "@/lib/auth";
import {
  deliveryOf,
  enrolmentSchema,
  type EnrolledSummary,
  type ExistingStudent,
  type SuggestedFee,
} from "@/lib/enrolment";
import { normalizeCnic } from "@/lib/identity";
import { fail, ok, type ActionResult } from "@/lib/result";
import { formatSession } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import type { Functions } from "@/lib/supabase/types";

/** Looks for a student who already has this CNIC or B-Form number. */
export async function findStudentByCnic(cnic: string): Promise<ActionResult<ExistingStudent | null>> {
  await requireActiveUser();

  const digits = normalizeCnic(cnic);
  if (digits.length !== 13) return ok(null);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .select("id, full_name, father_name, phone")
    .eq("cnic", digits)
    .maybeSingle();

  if (error) return fail(error);
  if (data === null) return ok(null);
  return ok({
    id: data.id,
    fullName: data.full_name,
    fatherName: data.father_name,
    phone: data.phone,
  });
}

/**
 * The fees of the latest admission for this programme. The database leaves out the AIOU fee
 * unless this person may see it.
 */
export async function getFeeSuggestions(programmeCode: string): Promise<ActionResult<SuggestedFee[]>> {
  await requireActiveUser();

  const programme = getProgramme(programmeCode);
  if (programme === undefined) return ok([]);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("suggest_fees", {
    p_programme_code: programmeCode,
    p_delivery_mode: deliveryOf(programme),
  });
  if (error) return fail(error);

  return ok(
    data.map((row) => ({
      semesterNumber: row.semester_number,
      studentFee: row.student_fee,
      // The database sends null for a fee this person may not see.
      aiouFee: row.aiou_fee as number | null,
      fromSession: row.from_session,
    })),
  );
}

/** Saves the student, the admission and one fee row per semester, all together or not at all. */
export async function enrolStudent(input: unknown): Promise<ActionResult<EnrolledSummary>> {
  const user = await requireActiveUser();

  const parsed = enrolmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail({
      code: "P0001",
      message: parsed.error.issues[0]?.message ?? "Some of the information is not valid.",
    });
  }
  const data = parsed.data;

  // The database refuses these too. Checking here gives a clearer message.
  if (user.role !== "owner" && (data.aiouFees !== null || data.discount !== null)) {
    return fail({ code: "42501", message: "Only the owner can enter the AIOU fee or give a discount." });
  }

  const programme = getProgramme(data.programmeCode);
  if (programme === undefined) {
    return fail({ code: "P0001", message: "Choose the programme." });
  }

  const args: Functions<"enrol_student">["Args"] = {
    p_programme_code: programme.code,
    p_programme_name: programme.fullName,
    p_start_session: data.startSession,
    p_semester_count: data.semesterCount,
    p_student_fees: data.studentFees,
    p_delivery_mode: deliveryOf(programme),
    p_status: data.status,
  };
  if (data.campusCode !== "") args.p_campus_code = data.campusCode;
  if (data.aiouFees !== null) args.p_aiou_fees = data.aiouFees;
  if (data.discount !== null) {
    args.p_discount_type = data.discount.type;
    args.p_discount_value = data.discount.value;
  }
  if (data.aiouStudentId !== "") args.p_aiou_student_id = data.aiouStudentId;
  if (data.admissionNotes !== "") args.p_admission_notes = data.admissionNotes;

  let studentName = "";
  const student = data.student;
  if (student.kind === "existing") {
    args.p_student_id = student.id;
  } else {
    studentName = student.fullName;
    args.p_full_name = student.fullName;
    args.p_father_name = student.fatherName;
    args.p_cnic = student.cnic;
    args.p_phone = student.phone;
    args.p_whatsapp_mode = student.whatsappMode;
    if (student.whatsappMode === "different") args.p_whatsapp_number = student.whatsappNumber;
    if (student.email !== "") args.p_email = student.email;
    if (student.districtCode !== "") args.p_district_code = student.districtCode;
    if (student.address !== "") args.p_address = student.address;
    if (student.notes !== "") args.p_student_notes = student.notes;
  }

  const supabase = await createClient();
  const { data: admission, error } = await supabase.rpc("enrol_student", args);
  if (error) return fail(error);

  if (student.kind === "existing") {
    const { data: found } = await supabase
      .from("students")
      .select("full_name")
      .eq("id", student.id)
      .maybeSingle();
    studentName = found?.full_name ?? "";
  }

  return ok({
    admissionId: admission.id,
    studentName,
    programmeName: programme.fullName,
    sessionLabel: formatSession(data.startSession),
  });
}
