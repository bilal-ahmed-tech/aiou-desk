import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/reports";
import { cleanSearch } from "@/lib/students";

describe("csvCell", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(csvCell('Ali, "Raza"')).toBe('"Ali, ""Raza"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });
  it("stops a spreadsheet from running a typed formula", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });
  it("leaves numbers and empty values alone", () => {
    expect(csvCell(-500)).toBe("-500");
    expect(csvCell(null)).toBe("");
  });
});

describe("toCsv", () => {
  it("lists months, a total, then the commission lines", () => {
    const csv = toCsv({
      year: 2026,
      months: [{ month: "2026-01-01", commission: 100, collected: 500, otherIncome: 0, expenses: 50, net: 50 }],
      commissionLines: [
        { admissionId: "a", confirmedOn: "2026-01-10", studentName: "Ayesha", programme: "Matric", studentFees: 15000, aiouFees: 11000, commission: 4000 },
      ],
      totals: { commission: 100, collected: 500, otherIncome: 0, expenses: 50, net: 50 },
    });
    const lines = csv.split("\r\n");
    expect(lines[1]).toBe("2026-01,100,500,0,50,50");
    expect(lines[2]).toBe("Total,100,500,0,50,50");
    expect(lines[5]).toBe("2026-01-10,Ayesha,Matric,15000,11000,4000");
  });
});

describe("cleanSearch", () => {
  it("removes characters that could change a filter", () => {
    expect(cleanSearch("ali,full_name.eq.x)")).toBe("alifullname.eq.x");
    expect(cleanSearch("100%")).toBe("100");
  });
  it("keeps names in other scripts", () => expect(cleanSearch("محمد نعیم")).toBe("محمد نعیم"));
  it("limits the length", () => expect(cleanSearch("a".repeat(200)).length).toBe(60));
});
