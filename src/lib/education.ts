/**
 * A student's previous education, as on the AIOU admission form: one entry per
 * degree. While the person types, every value is text; checkEducation turns it
 * into the numbers the database stores, or says what is wrong.
 */

export const EDUCATION_LEVELS = [
  { value: "matric", label: "Matric / SSC" },
  { value: "intermediate", label: "Intermediate / HSSC (FA, FSc, ICom)" },
  { value: "bachelor", label: "Bachelor (BA, BSc, BS)" },
  { value: "master", label: "Master (MA, MSc, MS)" },
  { value: "diploma", label: "Diploma or certificate" },
  { value: "other", label: "Other" },
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number]["value"];

const LEVEL_VALUES = EDUCATION_LEVELS.map((level) => level.value) as readonly string[];

export function isEducationLevel(value: string): value is EducationLevel {
  return LEVEL_VALUES.includes(value);
}

export function levelLabel(level: string): string {
  return EDUCATION_LEVELS.find((l) => l.value === level)?.label ?? level;
}

const EARLIEST_YEAR = 1960;

/** What the person types for one degree. */
export interface EducationFields {
  level: EducationLevel | "";
  degreeName: string;
  institute: string;
  rollNo: string;
  passingYear: string;
  obtainedMarks: string;
  totalMarks: string;
  grade: string;
}

/** One degree in the form, with the certificate file the person picked, if any. */
export interface EducationDraft extends EducationFields {
  /** Ties this entry to its certificate file when the form is sent. */
  key: string;
  certificate: File | null;
}

/** What the database stores for one degree. */
export interface EducationRow {
  level: EducationLevel;
  degree_name: string | null;
  institute: string;
  roll_no: string | null;
  passing_year: number;
  obtained_marks: number | null;
  total_marks: number | null;
  grade: string | null;
}

export type EducationErrors = Partial<Record<keyof EducationFields, string>>;

export function emptyEducationFields(): EducationFields {
  return {
    level: "",
    degreeName: "",
    institute: "",
    rollNo: "",
    passingYear: "",
    obtainedMarks: "",
    totalMarks: "",
    grade: "",
  };
}

export function emptyEducation(key: string): EducationDraft {
  return { ...emptyEducationFields(), key, certificate: null };
}

/** True when the person has not typed anything for this degree (a level alone does not count). */
export function isBlankEducation(fields: EducationFields): boolean {
  return (
    fields.degreeName.trim() === "" &&
    fields.institute.trim() === "" &&
    fields.rollNo.trim() === "" &&
    fields.passingYear.trim() === "" &&
    fields.obtainedMarks.trim() === "" &&
    fields.totalMarks.trim() === "" &&
    fields.grade.trim() === ""
  );
}

/** Keeps digits only, at most `max` of them. */
export function digitsOnly(value: string, max: number): string {
  return value.replace(/\D/g, "").slice(0, max);
}

function wholeNumber(text: string): number | null {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

/** Checks one degree. `thisYear` is the current year, so a future pass year is refused. */
export function checkEducation(
  fields: EducationFields,
  thisYear: number,
): { ok: true; row: EducationRow } | { ok: false; errors: EducationErrors } {
  const errors: EducationErrors = {};

  if (fields.level === "") errors.level = "Choose the kind of degree.";

  const institute = fields.institute.trim();
  if (institute === "") errors.institute = "Enter the board or university.";
  else if (institute.length > 120) errors.institute = "Use 120 characters or fewer.";

  const degree = fields.degreeName.trim();
  if (degree.length > 80) errors.degreeName = "Use 80 characters or fewer.";

  const rollNo = fields.rollNo.trim();
  if (rollNo.length > 30) errors.rollNo = "Use 30 characters or fewer.";

  const grade = fields.grade.trim();
  if (grade.length > 20) errors.grade = "Use 20 characters or fewer.";

  const year = wholeNumber(fields.passingYear);
  if (year === null) errors.passingYear = "Enter the year as four digits, like 2019.";
  else if (year < EARLIEST_YEAR || year > thisYear) {
    errors.passingYear = `Enter a year from ${EARLIEST_YEAR} to ${thisYear}.`;
  }

  const obtained = fields.obtainedMarks.trim() === "" ? null : wholeNumber(fields.obtainedMarks);
  if (fields.obtainedMarks.trim() !== "" && obtained === null) {
    errors.obtainedMarks = "Use whole numbers only.";
  }
  const total = fields.totalMarks.trim() === "" ? null : wholeNumber(fields.totalMarks);
  if (fields.totalMarks.trim() !== "" && (total === null || total < 1)) {
    errors.totalMarks = "Enter the total marks as a whole number.";
  }
  if (obtained !== null && total !== null && total >= 1 && obtained > total) {
    errors.obtainedMarks = "Marks obtained cannot be more than the total.";
  }

  if (Object.keys(errors).length > 0 || fields.level === "" || year === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    row: {
      level: fields.level,
      degree_name: degree === "" ? null : degree,
      institute,
      roll_no: rollNo === "" ? null : rollNo,
      passing_year: year,
      obtained_marks: obtained,
      total_marks: total,
      grade: grade === "" ? null : grade,
    },
  };
}

/** The name a degree's certificate is saved under in the student's documents. At most 60 characters. */
export function certificateName(row: Pick<EducationRow, "level" | "degree_name" | "passing_year">): string {
  const short = levelLabel(row.level).split(" (")[0] ?? row.level;
  const name = `${short}${row.degree_name ? ` ${row.degree_name}` : ""} ${row.passing_year}`;
  return `Certificate: ${name}`.slice(0, 60);
}

/** One line for a degree, for lists. */
export function educationSummary(row: Pick<EducationRow, "level" | "degree_name" | "institute" | "passing_year">): string {
  const short = levelLabel(row.level).split(" (")[0] ?? row.level;
  return `${short}${row.degree_name ? `, ${row.degree_name}` : ""}, ${row.institute}, ${row.passing_year}`;
}

/** "820 of 1100" or null when marks were not entered. */
export function marksText(obtained: number | null, total: number | null): string | null {
  if (obtained !== null && total !== null) return `${obtained} of ${total}`;
  if (obtained !== null) return `${obtained} marks`;
  if (total !== null) return `out of ${total}`;
  return null;
}

/** Boards and universities most students have studied under. Anything else is typed in. */
export const EDUCATION_BOARDS = [
  "BISE Lahore",
  "BISE Gujranwala",
  "BISE Faisalabad",
  "BISE Multan",
  "BISE Rawalpindi",
  "BISE Sargodha",
  "BISE Sahiwal",
  "BISE DG Khan",
  "BISE Bahawalpur",
  "BSEK Karachi",
  "BIEK Karachi",
  "BISE Hyderabad",
  "BISE Sukkur",
  "BISE Larkana",
  "BISE Mirpurkhas",
  "BISE Peshawar",
  "BISE Mardan",
  "BISE Abbottabad",
  "BISE Kohat",
  "BISE Swat",
  "BISE Malakand",
  "BISE Bannu",
  "BISE DI Khan",
  "BISE Quetta",
  "Federal Board Islamabad",
  "BISE Mirpur AJK",
  "Aga Khan Board",
  "Cambridge or Edexcel",
  "AIOU",
] as const;

/** Universities most degree holders studied at. Anything else is typed in. */
export const EDUCATION_UNIVERSITIES = [
  "AIOU",
  "University of the Punjab",
  "University of Karachi",
  "University of Peshawar",
  "University of Sindh",
  "University of Balochistan",
  "Bahauddin Zakariya University",
  "Islamia University of Bahawalpur",
  "University of Sargodha",
  "Government College University Lahore",
  "University of Education",
  "Virtual University of Pakistan",
  "Quaid-i-Azam University",
] as const;

/** Subjects or groups to pick from for each kind of degree. Anything else is typed in. */
export const EDUCATION_SUBJECTS: Record<EducationLevel, readonly string[]> = {
  matric: ["Science", "Arts", "General", "Computer Science", "Biology", "Commerce", "Technical", "Humanities"],
  intermediate: [
    "FSc Pre-Medical",
    "FSc Pre-Engineering",
    "FSc Computer Science",
    "ICS",
    "FA",
    "FA General Science",
    "ICom",
    "DAE",
    "Home Economics",
    "Fine Arts",
  ],
  bachelor: [
    "BA",
    "BA Honours",
    "BSc",
    "BCom",
    "BBA",
    "BS Computer Science",
    "BS Software Engineering",
    "BS Education",
    "BEd",
    "BS Mathematics",
    "BS English",
    "BS Islamic Studies",
    "BS Economics",
    "BS Psychology",
    "LLB",
    "ADP",
    "ADC",
  ],
  master: ["MA", "MSc", "MCom", "MBA", "MEd", "MS", "MPhil", "MSc Computer Science", "MA Education", "MA Islamic Studies", "MA English", "LLM"],
  diploma: ["DAE", "Diploma", "Certificate", "PTC", "CT", "Short course"],
  other: [],
};

/** Which kind of place to offer for a degree: boards for school levels, universities for degrees. */
export function institutesFor(level: EducationLevel | ""): {
  label: string;
  list: readonly string[];
  placeholder: string;
  other: string;
} {
  if (level === "bachelor" || level === "master") {
    return { label: "University", list: EDUCATION_UNIVERSITIES, placeholder: "Choose a university", other: "Another university" };
  }
  if (level === "diploma" || level === "other") {
    return {
      label: "Board or university",
      list: [...EDUCATION_BOARDS, ...EDUCATION_UNIVERSITIES.filter((u) => !(EDUCATION_BOARDS as readonly string[]).includes(u))],
      placeholder: "Choose one",
      other: "Another board or university",
    };
  }
  return { label: "Board", list: EDUCATION_BOARDS, placeholder: "Choose a board", other: "Another board" };
}

/** Grades and divisions to pick from. A value outside this list is still shown as it was saved. */
export const EDUCATION_GRADES = [
  "A+",
  "A",
  "B",
  "C",
  "D",
  "First division",
  "Second division",
  "Third division",
  "Pass",
] as const;

/** Years to pick from, newest first. */
export function educationYears(currentYear: number): string[] {
  const years: string[] = [];
  for (let year = currentYear; year >= 1960; year -= 1) years.push(String(year));
  return years;
}
