import { friendlyError } from "@/lib/errors";
import { csvCell } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@db/types/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Db = SupabaseClient<Database>;

export const DATASETS = ["students", "admissions", "fees", "payments", "documents", "refunds", "ledger"] as const;
export type Dataset = (typeof DATASETS)[number];

export const DATASET_LABELS: Record<Dataset, string> = {
  students: "Students",
  admissions: "Admissions",
  fees: "Fees by semester",
  payments: "Payments",
  documents: "Documents",
  refunds: "Refunds",
  ledger: "Income and expenses",
};

/** The file name part of a storage path. Only the name is ever exported, never the path or the file. */
export function fileBaseName(path: string | null | undefined): string | null {
  if (path === null || path === undefined) return null;
  const base = path.split("/").pop() ?? "";
  return base === "" ? null : base;
}

export function isDataset(value: string | null): value is Dataset {
  return DATASETS.some((d) => d === value);
}

type Cell = string | number | boolean | null;
export type BackupResult = { ok: true; headers: string[]; rows: Cell[][] } | { ok: false; error: string };

const PAGE = 1000;

/** Reads a whole table in pages, because one request returns at most 1,000 rows. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) return { error, data: [] as T[] };
    all.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return { error: null, data: all };
  }
}

/** One dataset as a plain table of text. Owner use only; the database also checks the role. */
export async function loadDataset(set: Dataset, client?: Db): Promise<BackupResult> {
  const supabase = client ?? (await createClient());

  switch (set) {
    case "students": {
      const r = await readAll((a, b) =>
        supabase.from("students").select("*").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["id", "full_name", "father_name", "cnic", "phone", "whatsapp_mode", "whatsapp_number", "email", "district_code", "address", "notes", "created_at"],
        rows: r.data.map((s) => [s.id, s.full_name, s.father_name, s.cnic, s.phone, s.whatsapp_mode, s.whatsapp_number, s.email, s.district_code, s.address, s.notes, s.created_at]),
      };
    }
    case "admissions": {
      const r = await readAll((a, b) =>
        supabase.from("admissions").select("*, students(full_name, cnic)").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["id", "student", "cnic", "programme", "delivery_mode", "start_session", "semester_count", "status", "confirmed_on", "discount_type", "discount_value", "aiou_student_id", "notes"],
        rows: r.data.map((x) => [x.id, x.students.full_name, x.students.cnic, x.programme_name, x.delivery_mode, x.start_session, x.semester_count, x.status, x.confirmed_on, x.discount_type, x.discount_value, x.aiou_student_id, x.notes]),
      };
    }
    case "fees": {
      const r = await readAll((a, b) =>
        supabase.from("fee_item_status").select("*").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["admission_id", "kind", "semester_number", "session", "description", "student_fee", "discount", "amount_due", "paid", "remaining"],
        rows: r.data.map((f) => [f.admission_id, f.kind, f.semester_number, f.session_code, f.description, f.student_fee, f.discount_applied, f.amount_due, f.paid, f.remaining]),
      };
    }
    case "payments": {
      const r = await readAll((a, b) =>
        supabase.from("payments").select("*, admissions(programme_name, students(full_name))").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["receipt_no", "paid_on", "student", "programme", "amount", "method", "paid_direct_to_aiou", "status", "void_reason", "note", "proof_name"],
        rows: r.data.map((p) => [p.receipt_no, p.paid_on, p.admissions.students.full_name, p.admissions.programme_name, p.amount, p.method, p.paid_direct_to_aiou, p.status, p.void_reason, p.note, fileBaseName(p.proof_path)]),
      };
    }
    case "documents": {
      const r = await readAll((a, b) =>
        supabase.from("documents").select("*, students(full_name)").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        // The Sheet keeps only file names: the original upload name, or the stored
        // file's name when none was given. Storage paths and passwords stay out.
        headers: ["student", "category", "other_name", "file_name", "mime_type", "size_bytes", "uploaded_at", "replaced"],
        rows: r.data.map((d) => [
          d.students.full_name,
          d.category,
          d.other_name,
          d.original_name ?? fileBaseName(d.storage_path),
          d.mime_type,
          d.size_bytes,
          d.created_at,
          d.replaced_at !== null,
        ]),
      };
    }
    case "refunds": {
      const r = await readAll((a, b) =>
        supabase.from("refunds").select("*, admissions(programme_name, students(full_name))").order("created_at").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["returned_on", "student", "programme", "amount", "method", "status", "void_reason", "note"],
        rows: r.data.map((x) => [x.returned_on, x.admissions.students.full_name, x.admissions.programme_name, x.amount, x.method, x.status, x.void_reason, x.note]),
      };
    }
    case "ledger": {
      const r = await readAll((a, b) =>
        supabase.from("ledger_entries").select("*, ledger_categories(name)").order("entry_date").range(a, b),
      );
      if (r.error) return { ok: false, error: friendlyError(r.error).message };
      return {
        ok: true,
        headers: ["entry_date", "kind", "category", "amount", "status", "void_reason", "note"],
        rows: r.data.map((e) => [e.entry_date, e.kind, e.ledger_categories.name, e.amount, e.status, e.void_reason, e.note]),
      };
    }
  }
}

/** The table as CSV text with a byte order mark, so Excel and Google Sheets read it as UTF-8. */
export function tableToCsv(headers: string[], rows: Cell[][]): string {
  const cell = (v: Cell) => csvCell(typeof v === "boolean" ? (v ? "yes" : "no") : v);
  return `﻿${[headers.join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n")}`;
}

/** The table as JSON text: a list of objects, one per row, keyed by the column names. */
export function tableToJson(headers: string[], rows: Cell[][]): string {
  const objects = rows.map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? null])));
  return JSON.stringify(objects, null, 2);
}
