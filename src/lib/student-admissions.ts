import type { AdmissionStatus } from "@/data/labels";

/** One earlier admission of a student, as shown while enrolling them in another programme. */
export interface StudentAdmissionSummary {
  admissionId: string;
  programmeCode: string;
  programmeName: string;
  status: AdmissionStatus;
  balanceDue: number;
  credit: number;
}

/** The earlier admissions that are still running in this programme (not cancelled). */
export function activeInProgramme(
  history: readonly StudentAdmissionSummary[],
  programmeCode: string,
): StudentAdmissionSummary[] {
  if (programmeCode === "") return [];
  return history.filter((a) => a.programmeCode === programmeCode && a.status !== "cancelled");
}
