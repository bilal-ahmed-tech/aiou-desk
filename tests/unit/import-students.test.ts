import { describe, expect, it } from "vitest";
import { parseCsv, readStudentCsv } from "@/lib/import-students";
import { tableToCsv } from "@/lib/backup";

const HEAD = "full_name,father_name,cnic,phone,email,address\r\n";

describe("parseCsv", () => {
  it("reads quoted cells with commas, quotes and line breaks", () => {
    expect(parseCsv('a,"b, c","say ""hi""","x\ny"\r\n1,2,3,4')).toEqual([
      ["a", "b, c", 'say "hi"', "x\ny"],
      ["1", "2", "3", "4"],
    ]);
  });
  it("ignores a byte order mark and blank lines", () => {
    expect(parseCsv("﻿a,b\r\n\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("readStudentCsv", () => {
  it("accepts a good row and cleans the CNIC and phone", () => {
    const r = readStudentCsv(`${HEAD}Ayesha Khan,Imran Khan,35201-1234567-1,0300 1234567,,Lahore`);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]).toMatchObject({ cnic: "3520112345671", full_name: "Ayesha Khan", address: "Lahore", email: null });
  });
  it("reports each bad line with its line number and keeps the good ones", () => {
    const r = readStudentCsv(`${HEAD}Ayesha Khan,Imran,3520112345671,03001234567,,\r\nBad,Dad,123,03001234567,,\r\nNo Phone,Dad,3520112345672,abc,,`);
    expect(r.rows).toHaveLength(1);
    expect(r.problems.map((p) => p.line)).toEqual([3, 4]);
  });
  it("refuses a repeated CNIC inside the file", () => {
    const row = "Ayesha Khan,Imran,3520112345671,03001234567,,";
    const r = readStudentCsv(`${HEAD}${row}\r\n${row}`);
    expect(r.rows).toHaveLength(1);
    expect(r.problems[0]?.message).toMatch(/repeated/);
  });
  it("names missing columns", () => {
    const r = readStudentCsv("name,cnic\r\nA,1");
    expect(r.rows).toEqual([]);
    expect(r.problems[0]?.message).toMatch(/full_name/);
  });
  it("refuses a bad email", () => {
    const r = readStudentCsv(`${HEAD}Ayesha Khan,Imran,3520112345671,03001234567,nope,`);
    expect(r.problems[0]?.message).toMatch(/email/);
  });
});

describe("tableToCsv", () => {
  it("writes yes/no, empty cells, and blocks formulas", () => {
    const text = tableToCsv(["a", "b", "c"], [[true, null, "=SUM(A1)"]]);
    expect(text).toBe("﻿a,b,c\r\nyes,,'=SUM(A1)");
  });
});
