import type { TermsPerYear } from "@/data/programmes";

/** "Semester" for most programmes, "Year" for Matric and FSc, which have one fee a year. */
export function termTitle(terms: TermsPerYear): "Semester" | "Year" {
  return terms === 1 ? "Year" : "Semester";
}

/** "semester", "semesters", "year" or "years", depending on how many there are. */
export function termWord(terms: TermsPerYear, count: number): string {
  const word = terms === 1 ? "year" : "semester";
  return count === 1 ? word : `${word}s`;
}
