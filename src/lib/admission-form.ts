import { getCampus } from "@/data/campuses";
import { getDistrict } from "@/data/districts";
import { DELIVERY_MODES, labelOf } from "@/data/labels";
import { levelLabel } from "@/lib/education";
import { friendlyError } from "@/lib/errors";
import { formatCnic, formatPhone, resolveWhatsapp } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/students";

/**
 * What the printed admission form shows, like a board admission or roll number slip: the student's
 * details, the programme, their education and a photo place. Money (fees, discounts, commission),
 * notes, referral, status and passwords are never read, so they cannot be printed.
 * Optional fields are empty text, never missing, so the form shows a blank line for them.
 */
export interface AdmissionForm {
  name: string;
  fatherName: string;
  cnic: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  district: string;
  tehsil: string;
  programme: string;
  deliveryMode: string;
  campus: string;
  session: string;
  aiouId: string;
  submittedOn: string;
  education: FormEducation[];
  /** The id of the student's current photo document, or null to leave the photo box empty. */
  photoId: string | null;
}

export interface FormEducation {
  level: string;
  degree: string;
  institute: string;
  rollNo: string;
  year: string;
  result: string;
}

export interface FormStudent {
  full_name: string;
  father_name: string;
  cnic: string;
  phone: string;
  whatsapp_mode: "same_as_phone" | "different" | "none";
  whatsapp_number: string | null;
  email: string | null;
  address: string | null;
  district_code: string | null;
  tehsil: string | null;
}

export interface FormAdmission {
  programme_name: string;
  delivery_mode: string;
  campus_code: string | null;
  start_session: string;
  aiou_student_id: string | null;
  submitted_on: string | null;
}

export interface FormEducationRow {
  level: string;
  degree_name: string | null;
  institute: string;
  roll_no: string | null;
  passing_year: number;
  obtained_marks: number | null;
  total_marks: number | null;
  grade: string | null;
}

/** The mode as a person reads it; an unknown saved value is still shown with a capital letter. */
function modeText(value: string): string {
  const label = labelOf(DELIVERY_MODES, value);
  if (label !== value) return label;
  const plain = value.replace(/_/g, " ").trim();
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}

const LEVEL_ORDER = ["matric", "intermediate", "bachelor", "master", "diploma", "other"];

function resultText(row: FormEducationRow): string {
  const parts: string[] = [];
  if (row.obtained_marks !== null) {
    parts.push(row.total_marks !== null ? `${row.obtained_marks} / ${row.total_marks}` : String(row.obtained_marks));
  }
  if (row.grade) parts.push(row.grade);
  return parts.join(", ");
}

export function buildAdmissionForm(
  student: FormStudent,
  admission: FormAdmission,
  education: FormEducationRow[],
  photoId: string | null,
): AdmissionForm {
  const whatsapp = resolveWhatsapp(student.whatsapp_mode, student.phone, student.whatsapp_number);
  const campus = admission.campus_code ? (getCampus(admission.campus_code)?.name ?? "") : "";
  return {
    name: student.full_name.trim(),
    fatherName: student.father_name.trim(),
    cnic: student.cnic ? formatCnic(student.cnic) : "",
    phone: student.phone ? formatPhone(student.phone) : "",
    whatsapp: whatsapp ? formatPhone(whatsapp) : "",
    email: student.email?.trim() ?? "",
    address: student.address?.trim() ?? "",
    district: student.district_code ? (getDistrict(student.district_code)?.name ?? "") : "",
    tehsil: student.tehsil?.trim() ?? "",
    programme: admission.programme_name,
    deliveryMode: modeText(admission.delivery_mode),
    campus,
    session: formatSession(admission.start_session),
    aiouId: admission.aiou_student_id?.trim() ?? "",
    submittedOn: admission.submitted_on ?? "",
    education: [...education]
      .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.passing_year - b.passing_year)
      .map((e) => ({
        level: levelLabel(e.level),
        degree: e.degree_name?.trim() ?? "",
        institute: e.institute.trim(),
        rollNo: e.roll_no?.trim() ?? "",
        year: String(e.passing_year),
        result: resultText(e),
      })),
    photoId,
  };
}

export interface FormChoice {
  admissionId: string;
  studentName: string;
  programmeName: string;
}

export type ChoicesResult = { ok: true; rows: FormChoice[] } | { ok: false; error: string };

const MAX_CHOICES = 10;

/** Finds admissions by the student's name or phone, newest first, for the picker. */
export async function findFormChoices(query: string): Promise<ChoicesResult> {
  const supabase = await createClient();
  const q = cleanSearch(query);
  let request = supabase
    .from("admissions")
    .select("id, programme_name, students!inner(full_name, phone)")
    .order("created_at", { ascending: false })
    .limit(MAX_CHOICES);
  if (q !== "") {
    const digits = q.replace(/\D/g, "");
    request =
      digits.length >= 3 && digits.length === q.replace(/[ -]/g, "").length
        ? request.ilike("students.phone", `%${digits}%`)
        : request.ilike("students.full_name", `%${q}%`);
  }
  const { data, error } = await request;
  if (error) return { ok: false, error: friendlyError(error).message };
  return {
    ok: true,
    rows: data.map((a) => ({
      admissionId: a.id,
      studentName: a.students.full_name,
      programmeName: a.programme_name,
    })),
  };
}

export type FormResult = { ok: true; form: AdmissionForm } | { ok: false; error: string };

const STUDENT_FIELDS =
  "full_name, father_name, cnic, phone, whatsapp_mode, whatsapp_number, email, address, district_code, tehsil";
const ADMISSION_FIELDS = "programme_name, delivery_mode, campus_code, start_session, aiou_student_id, submitted_on";

export async function loadAdmissionForm(admissionId: string): Promise<FormResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(`student_id, ${ADMISSION_FIELDS}, students(${STUDENT_FIELDS})`)
    .eq("id", admissionId)
    .maybeSingle();
  if (error) return { ok: false, error: friendlyError(error).message };
  if (data === null) return { ok: false, error: "That admission was not found." };

  const [education, photo] = await Promise.all([
    supabase
      .from("student_education")
      .select("level, degree_name, institute, roll_no, passing_year, obtained_marks, total_marks, grade")
      .eq("student_id", data.student_id),
    supabase
      .from("documents")
      .select("id")
      .eq("student_id", data.student_id)
      .eq("category", "photo")
      .is("replaced_at", null)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  if (education.error) return { ok: false, error: friendlyError(education.error).message };
  if (photo.error) return { ok: false, error: friendlyError(photo.error).message };

  return {
    ok: true,
    form: buildAdmissionForm(data.students, data, education.data, photo.data[0]?.id ?? null),
  };
}
