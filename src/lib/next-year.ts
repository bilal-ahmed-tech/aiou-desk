/**
 * Adding the next year's fees to an admission. Shared by the form and the server action.
 * The database checks the same rules again.
 */
import { z } from "zod";
import type { UserRole } from "@/data/labels";
import { SEMESTERS_PER_YEAR, parseMoney, type Errors } from "@/lib/enrolment";

/** What the screen keeps while the person types. */
export interface NextYearState {
  studentFees: string[];
  aiouFees: string[];
}

export function validateNextYear(state: NextYearState, count: number, role: UserRole): Errors {
  const errors: Errors = {};
  for (let index = 0; index < count; index += 1) {
    if (parseMoney(state.studentFees[index] ?? "") === null) {
      errors[`studentFee${index}`] = "Enter the fee.";
    }
  }
  if (role === "owner") {
    const typed = state.aiouFees.slice(0, count).filter((fee) => fee.trim() !== "");
    if (typed.length > 0 && typed.length < count) {
      errors.aiouFees = "Enter the AIOU fee for every fee shown, or leave them all empty.";
    }
    for (let index = 0; index < count; index += 1) {
      const text = state.aiouFees[index] ?? "";
      if (text.trim() !== "" && parseMoney(text) === null) {
        errors[`aiouFee${index}`] = "Enter a whole number.";
      }
    }
  }
  return errors;
}

const money = z.number().int().min(0).max(100_000_000);

export const nextYearSchema = z.object({
  admissionId: z.uuid(),
  studentFees: z.array(money).min(1).max(SEMESTERS_PER_YEAR),
  aiouFees: z.array(money).min(1).max(SEMESTERS_PER_YEAR).nullable(),
});

export type NextYearInput = z.infer<typeof nextYearSchema>;

export function toNextYearInput(
  admissionId: string,
  state: NextYearState,
  count: number,
  role: UserRole,
): NextYearInput {
  const studentFees = Array.from(
    { length: count },
    (_, index) => parseMoney(state.studentFees[index] ?? "") ?? 0,
  );
  const typed = state.aiouFees.slice(0, count).filter((fee) => fee.trim() !== "");
  const aiouFees =
    role === "owner" && count > 0 && typed.length === count
      ? Array.from({ length: count }, (_, index) => parseMoney(state.aiouFees[index] ?? "") ?? 0)
      : null;
  return { admissionId, studentFees, aiouFees };
}
