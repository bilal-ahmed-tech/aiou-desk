/**
 * Enrolment drafts: what is kept, how it is cleaned, and the shapes the screen and the server share.
 * A draft holds what was typed and nothing secret: passwords, the student photo and every attached
 * file stay in the page. Whatever comes back from the server is treated as untrusted and rebuilt
 * field by field, so an old, damaged or tampered draft can never break the form.
 */
import { z } from "zod";
import { ADMISSION_STATUSES, WHATSAPP_MODES } from "@/data/labels";
import { getProgramme } from "@/data/programmes";
import { EDUCATION_LEVELS, type EducationDraft } from "@/lib/education";
import type { FormState } from "@/lib/enrolment";

/** Keys that must never be saved in a draft. The database refuses them too. */
export const SECRET_KEYS = ["lmsPassword", "cmsPassword", "firstPaymentProof", "studentPhoto"] as const;

/** A draft bigger than this is refused. The database column allows a little more. */
export const DRAFT_MAX_BYTES = 28_000;
export const MAX_DRAFTS_PER_PERSON = 20;
export const DRAFT_TITLE_MAX = 120;
const MAX_EDUCATION = 8;
const MAX_FEES = 12;

export type DraftData = Record<string, unknown>;

/** The plain, secret-free copy of the form that is safe to send to the server. */
export function toDraftData(state: FormState): DraftData {
  const {
    lmsPassword: _lms,
    cmsPassword: _cms,
    firstPaymentProof: _proof,
    studentPhoto: _photo,
    education,
    ...rest
  } = state;
  return {
    ...rest,
    education: education.map(({ certificate: _certificate, ...fields }) => fields),
  };
}

const short = (fallback: string, max = 200) => z.string().max(max).catch(fallback);

const levelValues = EDUCATION_LEVELS.map((level) => level.value) as [string, ...string[]];

function educationSchema(fallbackKey: string) {
  return z.object({
    key: z.string().min(1).max(40).catch(fallbackKey),
    level: z.enum(["", ...levelValues]).catch(""),
    degreeName: short(""),
    institute: short(""),
    rollNo: short("", 40),
    passingYear: short("", 8),
    obtainedMarks: short("", 12),
    totalMarks: short("", 12),
    grade: short("", 24),
  });
}

/**
 * Rebuilds a form from saved data. Every field is checked on its own. Anything missing, of the wrong
 * type, too long or not one of the allowed choices falls back to the blank form's value, and unknown
 * keys are dropped. Secrets and files always come back empty.
 */
export function fromDraftData(data: unknown, blank: FormState): FormState {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return blank;
  const source = data as Record<string, unknown>;

  const statuses = ADMISSION_STATUSES.map((s) => s.value).filter((v) => v !== "cancelled") as [string, ...string[]];
  const whatsapp = WHATSAPP_MODES.map((m) => m.value) as [string, ...string[]];

  const schema = z.object({
    studentKind: z.enum(["new", "existing"]).catch(blank.studentKind),
    existing: z
      .object({
        id: z.uuid(),
        fullName: z.string().max(120),
        fatherName: z.string().max(120),
        phone: z.string().max(30),
      })
      .nullable()
      .catch(blank.existing),
    fullName: short(blank.fullName, 120),
    fatherName: short(blank.fatherName, 120),
    cnic: short(blank.cnic, 20),
    phone: short(blank.phone, 30),
    whatsappMode: z.enum(whatsapp).catch(blank.whatsappMode),
    whatsappNumber: short(blank.whatsappNumber, 30),
    email: short(blank.email, 254),
    provinceCode: short(blank.provinceCode, 20),
    districtCode: short(blank.districtCode, 20),
    tehsil: short(blank.tehsil, 80),
    address: short(blank.address, 500),
    studentNotes: short(blank.studentNotes, 1000),
    referralName: short(blank.referralName, 120),
    referralPhone: short(blank.referralPhone, 30),
    groupCode: short(blank.groupCode, 40),
    programmeCode: short(blank.programmeCode, 40),
    campusCode: short(blank.campusCode, 40),
    startSession: short(blank.startSession, 20),
    semesterCount: short(blank.semesterCount, 4),
    status: z.enum(statuses).catch(blank.status),
    statusTouched: z.boolean().catch(blank.statusTouched),
    feeScope: z.enum(["year", "half", "all"]).catch(blank.feeScope),
    studentFees: z.array(z.string().max(20)).max(MAX_FEES).catch(blank.studentFees),
    aiouFees: z.array(z.string().max(20)).max(MAX_FEES).catch(blank.aiouFees),
    discountType: z.enum(["", "fixed", "percent"]).catch(blank.discountType),
    discountValue: short(blank.discountValue, 20),
    aiouStudentId: short(blank.aiouStudentId, 40),
    admissionNotes: short(blank.admissionNotes, 1000),
    firstPaymentAmount: short(blank.firstPaymentAmount, 20),
    firstPaymentDate: short(blank.firstPaymentDate, 12),
    firstPaymentMethod: short(blank.firstPaymentMethod, 30),
    firstPaymentNote: short(blank.firstPaymentNote, 300),
    lmsUsername: short(blank.lmsUsername, 120),
    cmsUsername: short(blank.cmsUsername, 120),
  });
  const parsed = schema.parse(source);

  const rawEducation = Array.isArray(source.education) ? source.education.slice(0, MAX_EDUCATION) : [];
  const education: EducationDraft[] = rawEducation.flatMap((entry, index) => {
    if (typeof entry !== "object" || entry === null) return [];
    const result = educationSchema(`degree-${index + 1}`).safeParse(entry);
    return result.success
      ? [{ ...result.data, level: result.data.level as EducationDraft["level"], certificate: null }]
      : [];
  });

  return {
    ...blank,
    ...parsed,
    status: parsed.status as FormState["status"],
    whatsappMode: parsed.whatsappMode as FormState["whatsappMode"],
    education,
    // Secrets and files are never restored.
    lmsPassword: "",
    cmsPassword: "",
    firstPaymentProof: null,
    studentPhoto: null,
  };
}

/** True once the person has changed anything from the blank form, so empty forms never become drafts. */
export function isMeaningful(state: FormState, blank: FormState): boolean {
  return JSON.stringify(toDraftData(state)) !== JSON.stringify(toDraftData(blank));
}

/** The name a draft is listed under: the student, and the programme once one is chosen, so two drafts for one student can be told apart. */
export function draftTitle(data: unknown): string {
  const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const record = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  const existing = record.existing;
  const existingName =
    typeof existing === "object" && existing !== null ? clean((existing as Record<string, unknown>).fullName) : "";
  const name = clean(record.fullName) || existingName;
  const code = clean(record.programmeCode);
  const programme = code === "" ? undefined : getProgramme(code)?.name;
  const base = name === "" ? "Untitled enrolment" : name;
  return (programme === undefined ? base : `${base} · ${programme}`).slice(0, DRAFT_TITLE_MAX);
}

/** The size the server will measure, in bytes. */
export function draftBytes(data: DraftData): number {
  return new TextEncoder().encode(JSON.stringify(data)).length;
}

/** What the draft list shows for each draft. */
export interface DraftSummary {
  id: string;
  title: string;
  /** 0 to 3: the step the form was on. */
  step: number;
  studentId: string | null;
  updatedAt: string;
}

/** A draft loaded to continue. */
export interface LoadedDraft extends DraftSummary {
  version: number;
  data: unknown;
}

/** What one save can say. Only "saved" carries data. */
export type DraftSaveResult =
  | { ok: true; id: string; version: number; savedAt: string }
  | { ok: false; reason: "conflict" | "gone" | "rejected" | "error"; message: string };

export const STEP_NAMES = ["Student", "Programme", "Fees", "Review"] as const;
