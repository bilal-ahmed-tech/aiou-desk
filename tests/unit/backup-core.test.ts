import { describe, expect, it } from "vitest";
// @ts-expect-error plain script module without types
import { FORMAT_VERSION, SINGLE_ROW, TABLES, checkBackup, chunk, cleanRow } from "../../scripts/backup-core.mjs";

function goodFile() {
  const tables: Record<string, unknown[]> = { ledger_categories: [] };
  for (const t of [...TABLES, ...Object.keys(SINGLE_ROW)]) tables[t] = [];
  return { format: FORMAT_VERSION, tables };
}

describe("full backup rules", () => {
  it("puts a table after the tables it points to", () => {
    const at = (t: string) => TABLES.indexOf(t);
    expect(at("students")).toBeLessThan(at("admissions"));
    expect(at("documents")).toBeLessThan(at("student_education"));
    expect(at("admissions")).toBeLessThan(at("fee_items"));
    expect(at("fee_items")).toBeLessThan(at("payment_allocations"));
    expect(at("payments")).toBeLessThan(at("payment_allocations"));
    expect(at("payments")).toBeLessThan(at("voucher_snapshots"));
    expect(at("admissions")).toBeLessThan(at("follow_ups"));
  });

  it("accepts a complete file and names what is missing otherwise", () => {
    expect(checkBackup(goodFile())).toEqual([]);
    const broken = goodFile();
    delete broken.tables.payments;
    expect(checkBackup(broken).join(" ")).toContain('"payments"');
    expect(checkBackup({ ...goodFile(), format: 99 }).join(" ")).toContain("Unknown backup format");
    expect(checkBackup(null)).toEqual(["The file is not a backup."]);
  });

  it("clears who-did-it columns for accounts that no longer exist", () => {
    const known = new Set(["u1"]);
    const row = cleanRow({ id: "a", created_by: "u1", voided_by: "gone", note: "x" }, known);
    expect(row).toEqual({ id: "a", created_by: "u1", voided_by: null, note: "x" });
  });

  it("splits long lists into parts", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
