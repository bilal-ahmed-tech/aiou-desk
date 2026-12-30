import { describe, expect, it } from "vitest";
import {
  certificateName,
  EDUCATION_BOARDS,
  EDUCATION_GRADES,
  EDUCATION_SUBJECTS,
  EDUCATION_UNIVERSITIES,
  institutesFor,
  educationYears,
  checkEducation,
  digitsOnly,
  emptyEducationFields,
  isBlankEducation,
  marksText,
  type EducationFields,
} from "@/lib/education";

function fields(patch: Partial<EducationFields>): EducationFields {
  return { ...emptyEducationFields(), ...patch };
}

describe("checkEducation", () => {
  it("accepts a full entry and turns text into numbers", () => {
    const result = checkEducation(
      fields({
        level: "intermediate",
        degreeName: " FSc Pre-Engineering ",
        institute: "BISE Lahore",
        rollNo: "123456",
        passingYear: "2019",
        obtainedMarks: "820",
        totalMarks: "1100",
        grade: "A",
      }),
      2026,
    );
    expect(result).toEqual({
      ok: true,
      row: {
        level: "intermediate",
        degree_name: "FSc Pre-Engineering",
        institute: "BISE Lahore",
        roll_no: "123456",
        passing_year: 2019,
        obtained_marks: 820,
        total_marks: 1100,
        grade: "A",
      },
    });
  });

  it("only needs the kind, the board or university, and the year", () => {
    const result = checkEducation(fields({ level: "matric", institute: "BISE Gujranwala", passingYear: "2015" }), 2026);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.row.obtained_marks).toBeNull();
      expect(result.row.degree_name).toBeNull();
    }
  });

  it("says what is missing", () => {
    const result = checkEducation(fields({}), 2026);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["institute", "level", "passingYear"]);
    }
  });

  it("refuses a future year, an old year and marks above the total", () => {
    const base = { level: "bachelor", institute: "AIOU" } as const;
    const future = checkEducation(fields({ ...base, passingYear: "2030" }), 2026);
    const old = checkEducation(fields({ ...base, passingYear: "1950" }), 2026);
    const marks = checkEducation(
      fields({ ...base, passingYear: "2020", obtainedMarks: "900", totalMarks: "800" }),
      2026,
    );
    expect(future.ok).toBe(false);
    expect(old.ok).toBe(false);
    expect(!marks.ok && marks.errors.obtainedMarks).toMatch(/more than the total/);
  });

  it("refuses a total of zero and marks that are not whole numbers", () => {
    const zero = checkEducation(fields({ level: "matric", institute: "B", passingYear: "2015", totalMarks: "0" }), 2026);
    const decimal = checkEducation(
      fields({ level: "matric", institute: "B", passingYear: "2015", obtainedMarks: "8.5" }),
      2026,
    );
    expect(zero.ok).toBe(false);
    expect(decimal.ok).toBe(false);
  });
});

describe("helpers", () => {
  it("treats a form with only a level chosen as blank", () => {
    expect(isBlankEducation(fields({ level: "matric" }))).toBe(true);
    expect(isBlankEducation(fields({ institute: "x" }))).toBe(false);
  });

  it("keeps digits only and cuts to length", () => {
    expect(digitsOnly("20a19 5", 4)).toBe("2019");
  });

  it("names a certificate within 60 characters", () => {
    const name = certificateName({ level: "bachelor", degree_name: "BSc Computer Science", passing_year: 2021 });
    expect(name).toBe("Certificate: Bachelor BSc Computer Science 2021");
    const long = certificateName({ level: "other", degree_name: "x".repeat(80), passing_year: 2021 });
    expect(long.length).toBeLessThanOrEqual(60);
  });

  it("writes marks", () => {
    expect(marksText(820, 1100)).toBe("820 of 1100");
    expect(marksText(null, null)).toBeNull();
  });
});

describe("pick lists", () => {
  it("lists years newest first, down to 1960", () => {
    const years = educationYears(2026);
    expect(years[0]).toBe("2026");
    expect(years.at(-1)).toBe("1960");
    expect(new Set(years).size).toBe(years.length);
  });

  it("has no repeated board or grade", () => {
    expect(new Set(EDUCATION_BOARDS).size).toBe(EDUCATION_BOARDS.length);
    expect(new Set(EDUCATION_GRADES).size).toBe(EDUCATION_GRADES.length);
  });

  it("offers subjects for each kind of degree, with no repeats", () => {
    for (const [level, list] of Object.entries(EDUCATION_SUBJECTS)) {
      expect(new Set(list).size, level).toBe(list.length);
    }
    expect(EDUCATION_SUBJECTS.intermediate).toContain("FSc Pre-Medical");
    expect(EDUCATION_SUBJECTS.other).toEqual([]);
    expect(new Set(EDUCATION_UNIVERSITIES).size).toBe(EDUCATION_UNIVERSITIES.length);
  });

  it("offers boards for school levels and universities for degrees", () => {
    expect(institutesFor("matric").label).toBe("Board");
    expect(institutesFor("intermediate").list).toContain("BISE Lahore");
    expect(institutesFor("bachelor").label).toBe("University");
    expect(institutesFor("master").list).toContain("University of the Punjab");
    const mixed = institutesFor("diploma").list;
    expect(mixed).toContain("BISE Lahore");
    expect(mixed).toContain("University of Karachi");
    expect(new Set(mixed).size).toBe(mixed.length);
  });
});
