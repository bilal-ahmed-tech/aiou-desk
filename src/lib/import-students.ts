import { isValidCnic, normalizeCnic, normalizePhone } from "@/lib/identity";

/** Reads CSV text, including quoted cells with commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^﻿/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i);
    if (quoted) {
      if (ch === '"' && input.charAt(i + 1) === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input.charAt(i + 1) === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export interface StudentRow {
  full_name: string;
  father_name: string;
  cnic: string;
  phone: string;
  email: string | null;
  address: string | null;
}

export interface ImportProblem {
  line: number;
  message: string;
}

export const REQUIRED_COLUMNS = ["full_name", "father_name", "cnic", "phone"] as const;
export const MAX_IMPORT_ROWS = 500;

/** Checks every line of a student CSV. Lines with a problem are listed; the rest are returned ready to save. */
export function readStudentCsv(text: string): { rows: StudentRow[]; problems: ImportProblem[] } {
  const table = parseCsv(text);
  const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length > 0) {
    return { rows: [], problems: [{ line: 1, message: `The first line must name these columns: ${missing.join(", ")}.` }] };
  }
  if (table.length - 1 > MAX_IMPORT_ROWS) {
    return { rows: [], problems: [{ line: 1, message: `Import at most ${MAX_IMPORT_ROWS} students at a time.` }] };
  }
  const at = (row: string[], name: string) => (row[header.indexOf(name)] ?? "").trim();

  const rows: StudentRow[] = [];
  const problems: ImportProblem[] = [];
  const seen = new Set<string>();

  table.slice(1).forEach((row, index) => {
    const line = index + 2;
    const fullName = at(row, "full_name");
    const fatherName = at(row, "father_name");
    const cnic = normalizeCnic(at(row, "cnic"));
    const phone = normalizePhone(at(row, "phone"));
    const email = header.includes("email") ? at(row, "email") : "";
    const address = header.includes("address") ? at(row, "address") : "";

    if (fullName.length < 2) return void problems.push({ line, message: "The student's name is missing." });
    if (fatherName.length < 2) return void problems.push({ line, message: "The father's name is missing." });
    if (!isValidCnic(cnic)) return void problems.push({ line, message: "The CNIC must have 13 digits." });
    if (phone === null) return void problems.push({ line, message: "The phone number is not valid." });
    if (email !== "" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return void problems.push({ line, message: "The email is not valid." });
    }
    if (seen.has(cnic)) return void problems.push({ line, message: "This CNIC is repeated earlier in the file." });
    seen.add(cnic);
    rows.push({
      full_name: fullName.slice(0, 120),
      father_name: fatherName.slice(0, 120),
      cnic,
      phone,
      email: email === "" ? null : email.slice(0, 120),
      address: address === "" ? null : address.slice(0, 300),
    });
  });
  return { rows, problems };
}
