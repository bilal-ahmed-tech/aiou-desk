/**
 * The enrolment form: what the screen keeps, how each step is checked, and what is sent
 * to the server. The same checks run again on the server, and the database has the last word.
 */
import { checkEducation, isBlankEducation, type EducationDraft } from "@/lib/education";
import { z } from "zod";
import { CAMPUSES, type CampusCode } from "@/data/campuses";
import { PROVINCES, getDistrict } from "@/data/districts";
import type { AdmissionStatus, UserRole, WhatsappMode } from "@/data/labels";
import {
  getProgramme,
  getProgrammeGroup,
  listedCampuses,
  type DeliveryMode,
  type Programme,
} from "@/data/programmes";
import { isValidCnic, isValidPhone, normalizeCnic, normalizePhone } from "@/lib/identity";
import { todayInPakistan } from "@/lib/format";
import { previewEnrolment, type Discount, type EnrolmentPreview } from "@/lib/money";
import { termsPerYearFor, type TermsPerYear } from "@/data/programmes";
import { parseSession, semesterSessions } from "@/lib/sessions";

// ── What the screen keeps ────────────────────────────────────────────────

/** A new admission can start in any status except cancelled. */
export type NewAdmissionStatus = Exclude<AdmissionStatus, "cancelled">;

export interface ExistingStudent {
  id: string;
  fullName: string;
  fatherName: string;
  phone: string;
}

/** Everything is text while the person types. It becomes numbers only when checked. */
export interface FormState {
  studentKind: "new" | "existing";
  existing: ExistingStudent | null;

  fullName: string;
  fatherName: string;
  cnic: string;
  phone: string;
  whatsappMode: WhatsappMode;
  whatsappNumber: string;
  email: string;
  provinceCode: string;
  districtCode: string;
  tehsil: string;
  address: string;
  studentNotes: string;
  referralName: string;
  referralPhone: string;

  groupCode: string;
  programmeCode: string;
  campusCode: string;
  startSession: string;
  semesterCount: string;
  status: NewAdmissionStatus;
  /** True once the person has chosen the status, so we stop choosing it for them. */
  statusTouched: boolean;

  /** How much of the programme the fees below cover: the first year, half of it, or all of it. */
  feeScope: FeeScope;
  studentFees: string[];
  aiouFees: string[];
  discountType: "" | "fixed" | "percent";
  discountValue: string;

  aiouStudentId: string;
  admissionNotes: string;

  // Optional extras, saved after the enrolment itself.
  firstPaymentAmount: string;
  firstPaymentDate: string;
  firstPaymentMethod: string;
  firstPaymentNote: string;
  /** Picked on the review step, sent with the extras after the enrolment. Never part of toInput. */
  firstPaymentProof: File | null;
  studentPhoto: File | null;
  /** Previous degrees, one entry each. New students only. */
  education: EducationDraft[];
  lmsUsername: string;
  lmsPassword: string;
  cmsUsername: string;
  cmsPassword: string;
}

export function initialState(currentSession: string, today: string = todayInPakistan()): FormState {
  return {
    studentKind: "new",
    existing: null,
    fullName: "",
    fatherName: "",
    cnic: "",
    phone: "",
    whatsappMode: "same_as_phone",
    whatsappNumber: "",
    email: "",
    provinceCode: "",
    districtCode: "",
    tehsil: "",
    address: "",
    studentNotes: "",
    referralName: "",
    referralPhone: "",
    groupCode: "",
    programmeCode: "",
    campusCode: "",
    startSession: currentSession,
    semesterCount: "",
    status: "in_process",
    statusTouched: false,
    feeScope: "year",
    studentFees: [],
    aiouFees: [],
    discountType: "",
    discountValue: "",
    aiouStudentId: "",
    admissionNotes: "",
    firstPaymentAmount: "",
    firstPaymentDate: today,
    firstPaymentMethod: "cash",
    firstPaymentNote: "",
    firstPaymentProof: null,
    studentPhoto: null,
    education: [],
    lmsUsername: "",
    lmsPassword: "",
    cmsUsername: "",
    cmsPassword: "",
  };
}

/** Field name to message. A missing key means the field is fine. */
export type Errors = Record<string, string>;

// ── Reading what was typed ───────────────────────────────────────────────

/** "85,000" becomes 85000. Empty or not a whole number becomes null. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  return /^\d{1,9}$/.test(cleaned) ? Number(cleaned) : null;
}

/** The number of semesters, or null when it is empty or not between 1 and 12. */
export function parseSemesterCount(text: string): number | null {
  const value = parseMoney(text);
  return value !== null && value >= 1 && value <= 12 ? value : null;
}

/** An academic year is two semesters. */
export const SEMESTERS_PER_YEAR = 2;

/** How much of the programme the fees below cover: the first year, half of it, or all of it. */
export type FeeScope = "year" | "half" | "all";

/** Matric and FSc have one fee a year, so their programme is two fee periods long. */
export function termsOf(state: Pick<FormState, "programmeCode">): TermsPerYear {
  return termsPerYearFor(state.programmeCode);
}

/** How many fee periods the programme has: always 2 for Matric and FSc, the typed number otherwise. */
export function termCountOf(state: Pick<FormState, "programmeCode" | "semesterCount">): number | null {
  return termsOf(state) === 1 ? 2 : parseSemesterCount(state.semesterCount);
}

/** How many fee periods get a fee in the first year, or fewer for a short programme. */
export function firstYearCount(total: number, terms: TermsPerYear = 2): number {
  return Math.min(total, terms);
}

export interface FeeScopeOption {
  value: FeeScope;
  label: string;
  /** How many fee periods this choice asks a fee for. */
  count: number;
}

/**
 * The choices worth showing for a programme of this length. A choice is left out when it would ask
 * for the same number of fees as an earlier one, and a programme of one year or less has nothing
 * to choose.
 */
export function feeScopeOptions(total: number, terms: TermsPerYear = 2): FeeScopeOption[] {
  if (total < 1) return [];
  const year = firstYearCount(total, terms);
  const options: FeeScopeOption[] = [{ value: "year", label: "First year", count: year }];
  const half = Math.ceil(total / 2);
  if (half > year && half < total) {
    options.push({ value: "half", label: "Half the programme", count: half });
  }
  if (total > year) {
    options.push({ value: "all", label: total === 2 && terms === 1 ? "Both years" : "Whole programme", count: total });
  }
  return options;
}

/** The fee periods that get a fee now. A choice that does not fit the programme counts as the first year. */
export function billedCount(total: number, scope: FeeScope, terms: TermsPerYear = 2): number {
  const options = feeScopeOptions(total, terms);
  return (options.find((option) => option.value === scope) ?? options[0])?.count ?? 0;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ── Programme facts ──────────────────────────────────────────────────────

export function deliveryOf(programme: Programme): DeliveryMode {
  return getProgrammeGroup(programme.groupCode)?.mode ?? "odl";
}

/** The campuses to choose from for a Face-to-Face programme. */
export function campusOptions(programme: Programme): { code: CampusCode; name: string }[] {
  const listed = listedCampuses(programme);
  return listed === null ? [...CAMPUSES] : CAMPUSES.filter((campus) => listed.includes(campus.code));
}

// ── Checking each step ───────────────────────────────────────────────────

export function validateStudent(state: FormState): Errors {
  const errors: Errors = {};
  if (state.studentKind === "existing") {
    if (state.existing === null) errors.student = "Choose the student.";
    return errors;
  }
  if (state.fullName.trim() === "") errors.fullName = "Enter the student's name.";
  if (state.fatherName.trim() === "") errors.fatherName = "Enter the father's name.";
  if (!isValidCnic(state.cnic)) errors.cnic = "The CNIC or B-Form number must have 13 digits.";
  if (!isValidPhone(state.phone)) errors.phone = "Enter a phone number such as 0300 1234567.";
  if (state.whatsappMode === "different" && !isValidPhone(state.whatsappNumber)) {
    errors.whatsappNumber = "Enter the WhatsApp number, or choose another option.";
  }
  if (state.email.trim() !== "" && !EMAIL.test(state.email.trim())) {
    errors.email = "This email address is not right.";
  }
  if (!PROVINCES.some((province) => province.code === state.provinceCode)) {
    errors.provinceCode = "Choose the province.";
  }
  const district = getDistrict(state.districtCode);
  if (district === undefined || district.provinceCode !== state.provinceCode) {
    errors.districtCode = "Choose the district.";
  }
  if (state.tehsil.trim() === "") {
    errors.tehsil = "Enter the tehsil or town.";
  } else if (state.tehsil.trim().length > 120) {
    errors.tehsil = "Keep the tehsil under 120 characters.";
  }
  if (state.address.trim() === "") {
    errors.address = "Enter the address.";
  }
  if (state.referralPhone.trim() !== "" && !isValidPhone(state.referralPhone)) {
    errors.referralPhone = "Enter the referral's phone number, or leave it empty.";
  }
  Object.assign(errors, validateEducation(state));
  return errors;
}

/** The degrees the person filled in. An entry with nothing typed is ignored. */
export function filledEducation(state: FormState): EducationDraft[] {
  return state.education.filter((entry) => !isBlankEducation(entry));
}

/** Errors for the degrees, keyed "education.<number>.<field>" so each box can show its own. */
export function validateEducation(state: FormState, thisYear: number = new Date().getFullYear()): Errors {
  const errors: Errors = {};
  state.education.forEach((entry, index) => {
    if (isBlankEducation(entry)) return;
    const result = checkEducation(entry, thisYear);
    if (!result.ok) {
      for (const [field, message] of Object.entries(result.errors)) {
        errors[`education.${index}.${field}`] = message;
      }
    }
  });
  return errors;
}

export function validateProgramme(state: FormState): Errors {
  const errors: Errors = {};
  const programme = getProgramme(state.programmeCode);
  if (programme === undefined) {
    errors.programmeCode = "Choose the programme.";
  } else if (deliveryOf(programme) === "face_to_face") {
    const allowed = campusOptions(programme).map((campus) => campus.code);
    if (!allowed.some((code) => code === state.campusCode)) {
      errors.campusCode = "Choose the campus.";
    }
  }
  if (parseSession(state.startSession) === null) errors.startSession = "Choose the session.";
  if (termCountOf(state) === null) {
    errors.semesterCount = "Enter a number of semesters from 1 to 12.";
  }
  return errors;
}

export function validateFees(state: FormState, role: UserRole): Errors {
  const errors: Errors = {};
  const count = billedCount(termCountOf(state) ?? 0, state.feeScope, termsOf(state));

  for (let index = 0; index < count; index += 1) {
    if (parseMoney(state.studentFees[index] ?? "") === null) {
      errors[`studentFee${index}`] = "Enter the fee.";
    }
  }

  if (role === "owner") {
    const typed = state.aiouFees.slice(0, count).filter((fee) => fee.trim() !== "");
    if (typed.length > 0 && typed.length < count) {
      errors.aiouFees = "Enter the AIOU fee for every semester, or leave them all empty.";
    }
    for (let index = 0; index < count; index += 1) {
      const text = state.aiouFees[index] ?? "";
      if (text.trim() !== "" && parseMoney(text) === null) {
        errors[`aiouFee${index}`] = "Enter a whole number.";
      }
    }

    const hasDiscount = state.discountType !== "" || state.discountValue.trim() !== "";
    if (hasDiscount) {
      const value = parseMoney(state.discountValue);
      if (state.discountType === "") {
        errors.discount = "Choose fixed or percent.";
      } else if (value === null || value < 1) {
        errors.discount = "Enter the discount.";
      } else if (state.discountType === "percent" && value > 100) {
        errors.discount = "A percent discount cannot be more than 100.";
      }
    }
  }
  return errors;
}

/**
 * The optional extras on the review step: the first payment and the LMS/CMS logins.
 * `today` is "2026-12-09" in Pakistan time, passed in so the screen and the server agree.
 */
export function validateExtras(state: FormState, today: string): Errors {
  const errors: Errors = {};
  const amount = state.firstPaymentAmount.trim();
  if (amount !== "") {
    const value = parseMoney(amount);
    if (value === null || value < 1) {
      errors.firstPaymentAmount = "Enter the amount, or leave it empty for no payment.";
    }
    if (state.firstPaymentMethod === "other" && state.firstPaymentNote.trim() === "") {
      errors.firstPaymentNote = "Write a note when the method is Other.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(state.firstPaymentDate) || state.firstPaymentDate > today) {
      errors.firstPaymentDate = "Choose today or an earlier date.";
    }
  }
  return errors;
}

// ── Money for the preview ────────────────────────────────────────────────

/** Fees from an earlier admission of the same programme. */
export interface SuggestedFee {
  semesterNumber: number;
  studentFee: number;
  /** Null for an assistant, or when the earlier admission had no AIOU fee. */
  aiouFee: number | null;
  fromSession: string;
}

/** Same rule as the database: the latest earlier fee at or before this semester. */
export function suggestionFor(
  suggestions: readonly SuggestedFee[],
  semesterNumber: number,
): SuggestedFee | null {
  let found: SuggestedFee | null = null;
  for (const suggestion of suggestions) {
    if (suggestion.semesterNumber <= semesterNumber) found = suggestion;
  }
  return found;
}

export function discountOf(state: FormState): Discount | null {
  if (state.discountType === "") return null;
  const value = parseMoney(state.discountValue);
  return value === null || value < 1 ? null : { type: state.discountType, value };
}

/** Builds the live preview. A fee that is empty or not valid counts as zero. */
export function previewFor(
  state: FormState,
  role: UserRole,
  suggestions: readonly SuggestedFee[],
): { preview: EnrolmentPreview; aiouFromSuggestion: boolean } {
  const count = billedCount(termCountOf(state) ?? 0, state.feeScope, termsOf(state));
  const studentFees = Array.from(
    { length: count },
    (_, index) => parseMoney(state.studentFees[index] ?? "") ?? 0,
  );

  let aiouFromSuggestion = false;
  const aiouFees =
    role === "owner"
      ? Array.from({ length: count }, (_, index) => {
          const typed = parseMoney(state.aiouFees[index] ?? "");
          if (typed !== null) return typed;
          const suggested = suggestionFor(suggestions, index + 1)?.aiouFee ?? null;
          if (suggested !== null) aiouFromSuggestion = true;
          return suggested;
        })
      : undefined;

  const discount = role === "owner" ? discountOf(state) : null;
  return {
    preview: previewEnrolment({ studentFees, aiouFees, discount }),
    aiouFromSuggestion,
  };
}

/** True when the review step holds anything to save after the enrolment itself. */
export function hasExtras(state: FormState): boolean {
  return (
    state.firstPaymentAmount.trim() !== "" ||
    state.firstPaymentProof !== null ||
    state.studentPhoto !== null ||
    filledEducation(state).length > 0 ||
    state.lmsPassword !== "" ||
    state.cmsPassword !== ""
  );
}

/** The session each semester falls in, for the labels next to the fee boxes. */
export function semesterLabels(state: FormState): string[] {
  const total = termCountOf(state);
  const terms = termsOf(state);
  return total === null || parseSession(state.startSession) === null
    ? []
    : semesterSessions(state.startSession, billedCount(total, state.feeScope, terms), 2 / terms).map((session) => session.label);
}

// ── What is sent to the server ───────────────────────────────────────────

const money = z.number().int().min(0).max(100_000_000);

export const enrolmentSchema = z
  .object({
    student: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("existing"), id: z.uuid() }),
      z.object({
        kind: z.literal("new"),
        fullName: z.string().trim().min(1).max(120),
        fatherName: z.string().trim().min(1).max(120),
        cnic: z.string().refine(isValidCnic, "The CNIC must have 13 digits."),
        phone: z.string().refine(isValidPhone, "The phone number is not right."),
        whatsappMode: z.enum(["same_as_phone", "different", "none"]),
        whatsappNumber: z.string().max(30),
        email: z
          .string()
          .trim()
          .max(120)
          .refine((value) => value === "" || EMAIL.test(value), "The email is not right."),
        provinceCode: z.string().max(60),
        districtCode: z.string().max(60),
        tehsil: z.string().trim().min(1, "Enter the tehsil or town.").max(120),
        address: z.string().trim().min(1, "Enter the address.").max(300),
        notes: z.string().trim().max(500),
        referralName: z.string().trim().max(120),
        referralPhone: z.string().max(30),
      }),
    ]),
    programmeCode: z.string().refine((code) => getProgramme(code) !== undefined, "Unknown programme."),
    startSession: z.string().refine((code) => parseSession(code) !== null, "Unknown session."),
    semesterCount: z.number().int().min(1).max(12),
    termsPerYear: z.union([z.literal(1), z.literal(2)]),
    status: z.enum(["advance", "in_process", "objection", "confirmed"]),
    campusCode: z.string().max(60),
    studentFees: z.array(money).min(1).max(12),
    aiouFees: z.array(money).max(12).nullable(),
    discount: z
      .object({ type: z.enum(["fixed", "percent"]), value: z.number().int().min(1) })
      .nullable(),
    aiouStudentId: z.string().trim().max(40),
    admissionNotes: z.string().trim().max(500),
  })
  .superRefine((input, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });

    if (input.termsPerYear !== termsPerYearFor(input.programmeCode)) {
      problem("This programme has a different fee schedule.");
    }
    if (input.termsPerYear === 1 && input.semesterCount !== 2) {
      problem("Matric and FSc are two years long.");
    }
    const allowed = feeScopeOptions(input.semesterCount, input.termsPerYear).map((option) => option.count);
    if (!allowed.includes(input.studentFees.length)) {
      problem("Enter fees for the first year, half the programme or the whole programme.");
    }
    if (input.aiouFees !== null && input.aiouFees.length !== input.studentFees.length) {
      problem("Enter an AIOU fee for each semester that has a student fee.");
    }
    if (input.discount?.type === "percent" && input.discount.value > 100) {
      problem("A percent discount cannot be more than 100.");
    }
    if (input.student.kind === "new" && input.student.whatsappMode === "different") {
      if (!isValidPhone(input.student.whatsappNumber)) problem("The WhatsApp number is not right.");
    }
    const newStudent = input.student.kind === "new" ? input.student : null;
    if (newStudent !== null) {
      const district = getDistrict(newStudent.districtCode);
      if (
        !PROVINCES.some((province) => province.code === newStudent.provinceCode) ||
        district === undefined ||
        district.provinceCode !== newStudent.provinceCode
      ) {
        problem("Choose the province and district.");
      }
    }
    if (
      input.student.kind === "new" &&
      input.student.referralPhone !== "" &&
      !isValidPhone(input.student.referralPhone)
    ) {
      problem("The referral's phone number is not right.");
    }
    const programme = getProgramme(input.programmeCode);
    if (programme !== undefined && deliveryOf(programme) === "face_to_face") {
      if (!campusOptions(programme).some((campus) => campus.code === input.campusCode)) {
        problem("Choose a campus that offers this programme.");
      }
    }
  });

export type EnrolmentInput = z.infer<typeof enrolmentSchema>;

/** Turns the screen's text into what the server expects. Call it only after the steps pass. */
export function toInput(state: FormState, role: UserRole): EnrolmentInput {
  const semesters = termCountOf(state) ?? 0;
  const terms = termsOf(state);
  const count = billedCount(semesters, state.feeScope, terms);
  const studentFees = Array.from(
    { length: count },
    (_, index) => parseMoney(state.studentFees[index] ?? "") ?? 0,
  );

  // The owner either types the AIOU fee for every semester or leaves it for the database to copy.
  const typedAiou = state.aiouFees.slice(0, count).filter((fee) => fee.trim() !== "");
  const aiouFees =
    role === "owner" && count > 0 && typedAiou.length === count
      ? Array.from({ length: count }, (_, index) => parseMoney(state.aiouFees[index] ?? "") ?? 0)
      : null;

  const discount = role === "owner" ? discountOf(state) : null;

  const programme = getProgramme(state.programmeCode);
  const faceToFace = programme !== undefined && deliveryOf(programme) === "face_to_face";

  return {
    student:
      state.studentKind === "existing" && state.existing !== null
        ? { kind: "existing", id: state.existing.id }
        : {
            kind: "new",
            fullName: state.fullName.trim(),
            fatherName: state.fatherName.trim(),
            cnic: normalizeCnic(state.cnic),
            phone: normalizePhone(state.phone) ?? state.phone,
            whatsappMode: state.whatsappMode,
            whatsappNumber:
              state.whatsappMode === "different"
                ? (normalizePhone(state.whatsappNumber) ?? state.whatsappNumber)
                : "",
            email: state.email.trim(),
            provinceCode: state.provinceCode,
            districtCode: state.districtCode,
            tehsil: state.tehsil.trim(),
            address: state.address.trim(),
            notes: state.studentNotes.trim(),
            referralName: state.referralName.trim(),
            referralPhone:
              state.referralPhone.trim() === ""
                ? ""
                : (normalizePhone(state.referralPhone) ?? state.referralPhone.trim()),
          },
    programmeCode: state.programmeCode,
    startSession: state.startSession,
    semesterCount: semesters,
    termsPerYear: terms,
    status: state.status,
    campusCode: faceToFace ? state.campusCode : "",
    studentFees,
    aiouFees,
    discount,
    aiouStudentId: state.aiouStudentId.trim(),
    admissionNotes: state.admissionNotes.trim(),
  };
}

/** What the server tells the screen after saving. */
export interface EnrolledSummary {
  admissionId: string;
  studentId: string;
  studentName: string;
  programmeName: string;
  sessionLabel: string;
}
