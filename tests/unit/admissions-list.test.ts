import { describe, expect, it } from "vitest";
import { checkFilter, moneyFilter, statusFilter, ADMISSION_STATUS_FILTERS } from "@/lib/admissions-list";
import { activeInProgramme, type StudentAdmissionSummary } from "@/lib/student-admissions";

describe("admission list filters", () => {
  it("falls back to the everyday view for anything unknown", () => {
    expect(statusFilter(undefined)).toBe("open");
    expect(statusFilter("nonsense")).toBe("open");
    expect(statusFilter("<script>")).toBe("open");
    expect(moneyFilter(undefined)).toBe("any");
    expect(moneyFilter("1=1")).toBe("any");
    expect(checkFilter("1=1")).toBe("any");
    expect(checkFilter("check")).toBe("check");
  });

  it("accepts every listed choice", () => {
    for (const option of ADMISSION_STATUS_FILTERS) expect(statusFilter(option.value)).toBe(option.value);
    expect(moneyFilter("owes")).toBe("owes");
    expect(moneyFilter("paid")).toBe("paid");
    expect(moneyFilter("credit")).toBe("credit");
  });

  it("lists open first, so the default leaves the address clean", () => {
    expect(ADMISSION_STATUS_FILTERS[0].value).toBe("open");
  });
});

describe("activeInProgramme", () => {
  const row = (programmeCode: string, status: StudentAdmissionSummary["status"]): StudentAdmissionSummary => ({
    admissionId: `${programmeCode}-${status}`,
    programmeCode,
    programmeName: programmeCode,
    status,
    balanceDue: 0,
    credit: 0,
  });

  it("finds a running admission in the same programme", () => {
    const history = [row("matric", "confirmed"), row("intermediate", "in_process")];
    expect(activeInProgramme(history, "matric")).toHaveLength(1);
    expect(activeInProgramme(history, "bs-cs")).toHaveLength(0);
  });

  it("ignores cancelled admissions and an empty choice", () => {
    expect(activeInProgramme([row("matric", "cancelled")], "matric")).toHaveLength(0);
    expect(activeInProgramme([row("matric", "confirmed")], "")).toHaveLength(0);
  });
});
