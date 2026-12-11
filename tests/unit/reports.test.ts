import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { YearReportPdf } from "@/components/reports/year-report-pdf";
import { csvCell, issuedByLine, pdfFileName, toCsv, type YearReport } from "@/lib/reports";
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

describe("pdfFileName", () => {
  it("names the download after the year", () => {
    expect(pdfFileName(2026)).toBe("aiou-report-2026.pdf");
  });
});

describe("issuedByLine", () => {
  it("uses the teacher name and phone", () => {
    expect(issuedByLine({ businessName: "AIOU Desk", teacherName: "Sir Ahmad", teacherPhone: "0300 1234567" })).toBe(
      "Issued by Sir Ahmad, 0300 1234567",
    );
  });
  it("falls back to the business name, then to AIOU Desk", () => {
    expect(issuedByLine({ businessName: "City Academy", teacherName: "  ", teacherPhone: "" })).toBe("Issued by City Academy");
    expect(issuedByLine({})).toBe("Issued by AIOU Desk");
  });
});

const SAMPLE_REPORT: YearReport = {
  year: 2026,
  months: [{ month: "2026-01-01", commission: 100, collected: 500, otherIncome: 0, expenses: 50, net: 50 }],
  commissionLines: [
    { admissionId: "a", confirmedOn: "2026-01-10", studentName: "Ayesha", programme: "Matric", studentFees: 15000, aiouFees: 11000, commission: 4000 },
    { admissionId: "b", confirmedOn: "2026-02-10", studentName: "Bilal", programme: "FA", studentFees: 20000, aiouFees: 15000, commission: null },
  ],
  totals: { commission: 100, collected: 500, otherIncome: 0, expenses: 50, net: 50 },
};

describe("YearReportPdf", () => {
  it("renders a real PDF file", async () => {
    const doc = createElement(YearReportPdf, { report: SAMPLE_REPORT, issuedBy: "Issued by Sir Ahmad, 0300 1234567" });
    const buffer = await renderToBuffer(doc as unknown as Parameters<typeof renderToBuffer>[0]);
    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(1000);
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
