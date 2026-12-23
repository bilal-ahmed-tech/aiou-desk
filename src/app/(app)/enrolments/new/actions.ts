"use server";

import { getProgramme } from "@/data/programmes";
import { z } from "zod";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { requireActiveUser } from "@/lib/auth";
import {
  cleanFileName,
  DOCUMENT_TYPES,
  MAX_DOCUMENT_BYTES,
  sniffMime,
} from "@/lib/documents";
import {
  deliveryOf,
  enrolmentSchema,
  parseMoney,
  type EnrolledSummary,
  type ExistingStudent,
  type SuggestedFee,
} from "@/lib/enrolment";
import { checkEducation, EDUCATION_LEVELS, type EducationFields } from "@/lib/education";
import { saveCertificate } from "@/lib/education-server";
import { normalizeCnic } from "@/lib/identity";
import { fail, ok, type ActionResult } from "@/lib/result";
import { formatSession } from "@/lib/sessions";
import type { StudentAdmissionSummary } from "@/lib/student-admissions";
import { getStudentHistory } from "@/lib/student-history";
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

/** The student's earlier admissions, so the form can show them and warn about a repeat. */
export async function loadStudentHistory(studentId: string): Promise<ActionResult<StudentAdmissionSummary[]>> {
  await requireActiveUser();
  if (!z.uuid().safeParse(studentId).success) return ok([]);
  return ok(await getStudentHistory(studentId));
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

  // The generated types do not know the referral columns yet; the database does.
  const args: Functions<"enrol_student">["Args"] & {
    p_referral_name?: string;
    p_referral_phone?: string;
  } = {
    p_programme_code: programme.code,
    p_programme_name: programme.fullName,
    p_start_session: data.startSession,
    p_semester_count: data.semesterCount,
    p_terms_per_year: data.termsPerYear,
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
    // The province is not stored; the schema already checked it matches the district.
    if (student.districtCode !== "") args.p_district_code = student.districtCode;
    if (student.tehsil !== "") args.p_tehsil = student.tehsil;
    if (student.address !== "") args.p_address = student.address;
    if (student.notes !== "") args.p_student_notes = student.notes;
    if (student.referralName !== "") args.p_referral_name = student.referralName;
    if (student.referralPhone !== "") args.p_referral_phone = student.referralPhone;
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
    studentId: admission.student_id,
    studentName,
    programmeName: programme.fullName,
    sessionLabel: formatSession(data.startSession),
  });
}

// ── Optional extras, saved after the enrolment ────────────────────────────

const METHODS = PAYMENT_METHODS.map((method) => method.value) as [string, ...string[]];

const extrasFieldsSchema = z.object({
  admissionId: z.uuid(),
  studentId: z.uuid(),
  amount: z.string().max(20),
  paidOn: z.string().max(20),
  method: z.string().max(30),
  note: z.string().max(300),
  lmsUsername: z.string().max(80),
  lmsPassword: z.string().max(200),
  cmsUsername: z.string().max(80),
  cmsPassword: z.string().max(200),
});

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

const educationItemSchema = z.object({
  key: z.string().min(1).max(60),
  level: z.enum(EDUCATION_LEVELS.map((l) => l.value) as [string, ...string[]]),
  degreeName: z.string().max(200),
  institute: z.string().max(400),
  rollNo: z.string().max(200),
  passingYear: z.string().max(10),
  obtainedMarks: z.string().max(20),
  totalMarks: z.string().max(20),
  grade: z.string().max(200),
});

/** The degrees sent with the enrolment extras. A bad or missing list is treated as none. */
function parseEducation(json: string): { key: string; fields: EducationFields }[] {
  if (json === "") return [];
  try {
    const parsed = z.array(educationItemSchema).max(12).safeParse(JSON.parse(json));
    if (!parsed.success) return [];
    return parsed.data.map(({ key, ...fields }) => ({ key, fields: fields as EducationFields }));
  } catch {
    return [];
  }
}

/** Reads and checks an uploaded file. Returns the bytes and mime, or a message. */
async function readFile(
  form: FormData,
  key: string,
): Promise<{ bytes: Uint8Array; mime: keyof typeof DOCUMENT_TYPES; size: number; name: string } | { error: string }> {
  const file = form.get(key);
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_DOCUMENT_BYTES) return { error: "The file must be 5 MB or smaller." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(bytes);
  if (mime === null) return { error: "Only JPG, PNG, WebP or PDF files are allowed." };
  return { bytes, mime, size: file.size, name: cleanFileName(file.name) };
}

/**
 * Saves what the review step collected, after the enrolment already succeeded:
 * the first payment (with its screenshot), the student photo and the LMS/CMS logins.
 * Each part is tried on its own; a failure becomes a warning, never a lost enrolment.
 */
export async function saveEnrolmentExtras(formData: FormData): Promise<ActionResult<{ warnings: string[] }>> {
  await requireActiveUser();

  const parsed = extrasFieldsSchema.safeParse({
    admissionId: text(formData, "admissionId"),
    studentId: text(formData, "studentId"),
    amount: text(formData, "amount"),
    paidOn: text(formData, "paidOn"),
    method: text(formData, "method"),
    note: text(formData, "note"),
    lmsUsername: text(formData, "lmsUsername"),
    lmsPassword: text(formData, "lmsPassword"),
    cmsUsername: text(formData, "cmsUsername"),
    cmsPassword: text(formData, "cmsPassword"),
  });
  if (!parsed.success) {
    return fail({ code: "P0001", message: "Check the extra details." });
  }
  const d = parsed.data;
  const warnings: string[] = [];
  const supabase = await createClient();

  // First payment ---------------------------------------------------------
  const amount = parseMoney(d.amount);
  const wantsPayment = d.amount.trim() !== "";
  const hasProof = formData.get("proof") instanceof File && (formData.get("proof") as File).size > 0;
  if (wantsPayment) {
    if (amount === null || amount < 1) {
      warnings.push("The first payment was not recorded: enter a whole amount.");
    } else if (!METHODS.includes(d.method as (typeof METHODS)[number])) {
      warnings.push("The first payment was not recorded: choose a payment method.");
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(d.paidOn)) {
      warnings.push("The first payment was not recorded: the date is not right.");
    } else {
      let proofPath: string | null = null;
      if (hasProof) {
        const proof = await readFile(formData, "proof");
        if ("error" in proof) {
          warnings.push(`The payment proof was not saved (${proof.error})`);
        } else {
          proofPath = `${d.admissionId}/enrolment-${crypto.randomUUID()}.${DOCUMENT_TYPES[proof.mime]}`;
          const upload = await supabase.storage
            .from("payment-proofs")
            .upload(proofPath, proof.bytes, { contentType: proof.mime, upsert: false });
          if (upload.error) {
            warnings.push("The payment proof was not saved. The payment can still take one on the admission page.");
            proofPath = null;
          }
        }
      }
      const args: Functions<"record_payment">["Args"] = {
        p_admission_id: d.admissionId,
        p_amount: amount,
        p_method: d.method as Functions<"record_payment">["Args"]["p_method"],
        p_paid_on: d.paidOn,
        p_paid_direct_to_aiou: false,
      };
      if (d.note.trim() !== "") args.p_note = d.note.trim();
      if (proofPath !== null) args.p_proof_path = proofPath;
      const { error } = await supabase.rpc("record_payment", args);
      if (error) {
        warnings.push(`The first payment was not recorded. Record it on the admission page: ${error.message}`);
      }
    }
  } else if (hasProof) {
    warnings.push("A proof image was chosen but no payment amount, so it was not saved.");
  }

  // Student photo ---------------------------------------------------------
  if (formData.get("photo") instanceof File && (formData.get("photo") as File).size > 0) {
    const photo = await readFile(formData, "photo");
    if ("error" in photo) {
      warnings.push(`The student photo was not saved (${photo.error})`);
    } else {
      const path = `students/${d.studentId}/photo-${crypto.randomUUID()}.${DOCUMENT_TYPES[photo.mime]}`;
      const upload = await supabase.storage
        .from("documents")
        .upload(path, photo.bytes, { contentType: photo.mime, upsert: false });
      if (upload.error) {
        warnings.push("The student photo was not saved. It can be added on the admission page.");
      } else {
        const { error } = await supabase.rpc("add_document", {
          p_student_id: d.studentId,
          p_category: "photo",
          p_storage_path: path,
          p_mime_type: photo.mime,
          p_size_bytes: photo.size,
          p_original_name: photo.name,
        });
        if (error) warnings.push("The student photo was not saved. It can be added on the admission page.");
      }
    }
  }

  // Previous education ------------------------------------------------------
  const degrees = parseEducation(text(formData, "education"));
  for (const [index, degree] of degrees.entries()) {
    const checked = checkEducation(degree.fields, new Date().getFullYear());
    if (!checked.ok) {
      warnings.push(`Degree ${index + 1} was not saved. Add it on the student page.`);
      continue;
    }
    const { data: saved, error } = await supabase
      .from("student_education")
      .insert({ student_id: d.studentId, ...checked.row })
      .select("id")
      .single();
    if (error) {
      warnings.push(`Degree ${index + 1} was not saved. Add it on the student page.`);
      continue;
    }
    const file = formData.get(`educationCert_${degree.key}`);
    if (file instanceof File && file.size > 0) {
      const problem = await saveCertificate(supabase, d.studentId, saved.id, checked.row, file);
      if (problem !== null) {
        warnings.push(`The certificate for degree ${index + 1} was not saved: ${problem}`);
      }
    }
  }

  // LMS / CMS logins ---------------------------------------------------------
  for (const system of ["lms", "cms"] as const) {
    const username = system === "lms" ? d.lmsUsername : d.cmsUsername;
    const password = system === "lms" ? d.lmsPassword : d.cmsPassword;
    if (password === "") continue;
    const { error } = await supabase.rpc("set_credential", {
      p_student_id: d.studentId,
      p_system: system,
      p_username: username,
      p_password: password,
    });
    if (error) {
      warnings.push(`The ${system.toUpperCase()} login was not saved. It can be added on the admission page.`);
    }
  }

  return ok({ warnings });
}
