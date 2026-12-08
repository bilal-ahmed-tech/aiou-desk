/**
 * Words shown on screen for values stored in the database.
 * Every `value` must match the matching type in the database.
 */

export const ADMISSION_STATUSES = [
  { value: "advance", label: "Advance", help: "Added before the session opens" },
  { value: "in_process", label: "In process", help: "Collecting details or sent to AIOU" },
  { value: "objection", label: "Objection", help: "AIOU raised a problem" },
  { value: "confirmed", label: "Confirmed", help: "AIOU confirmed the admission" },
  { value: "cancelled", label: "Cancelled", help: "Rejected by AIOU, or the student left" },
] as const;
export type AdmissionStatus = (typeof ADMISSION_STATUSES)[number]["value"];

export const CANCEL_REASONS = [
  { value: "rejected_by_aiou", label: "Rejected by AIOU" },
  { value: "student_left", label: "Student left" },
  { value: "changed_programme", label: "Changed programme" },
  { value: "other", label: "Other" },
] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number]["value"];

export const WHATSAPP_MODES = [
  { value: "same_as_phone", label: "Same as phone" },
  { value: "different", label: "Different number" },
  { value: "none", label: "No WhatsApp" },
] as const;
export type WhatsappMode = (typeof WHATSAPP_MODES)[number]["value"];

export const DOCUMENT_CATEGORIES = [
  { value: "photo", label: "Photo" },
  { value: "student_cnic", label: "Student CNIC / B-Form" },
  { value: "father_cnic", label: "Father CNIC" },
  { value: "certificate", label: "Certificate / Marksheet" },
  { value: "other", label: "Other" },
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number]["value"];

export const DELIVERY_MODES = [
  { value: "odl", label: "Distance learning (ODL)" },
  { value: "face_to_face", label: "Face to Face" },
] as const;

export const USER_ROLES = [
  { value: "owner", label: "Owner" },
  { value: "assistant", label: "Assistant" },
] as const;
export type UserRole = (typeof USER_ROLES)[number]["value"];

export const LEDGER_KINDS = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
] as const;

export const CREDENTIAL_SYSTEMS = [
  { value: "lms", label: "LMS" },
  { value: "cms", label: "CMS" },
] as const;

type Labelled = readonly { readonly value: string; readonly label: string }[];

/** Looks up the label for a stored value. Falls back to the value itself. */
export function labelOf(list: Labelled, value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  return list.find((item) => item.value === value)?.label ?? value;
}
