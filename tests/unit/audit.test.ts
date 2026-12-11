import { describe, expect, it } from "vitest";
import {
  auditFieldLabel,
  auditHighlights,
  auditTableLabel,
  cleanAuditOrder,
  cleanAuditTable,
  describeAudit,
  diffAuditRows,
  formatAuditValue,
} from "@/lib/audit";

describe("cleanAuditTable / cleanAuditOrder", () => {
  it("keeps known tables and drops anything else", () => {
    expect(cleanAuditTable("payments")).toBe("payments");
    expect(cleanAuditTable("not_a_table")).toBe("");
    expect(cleanAuditTable("")).toBe("");
  });
  it("only allows the two sort orders", () => {
    expect(cleanAuditOrder("oldest")).toBe("oldest");
    expect(cleanAuditOrder("newest")).toBe("newest");
    expect(cleanAuditOrder("sideways")).toBe("newest");
  });
});

describe("auditTableLabel", () => {
  it("uses friendly names and falls back to title case", () => {
    expect(auditTableLabel("payments")).toBe("Payments");
    expect(auditTableLabel("profiles")).toBe("Team");
    expect(auditTableLabel("fee_items")).toBe("Fee items");
    expect(auditTableLabel("some_new_table")).toBe("Some New Table");
  });
});

describe("auditFieldLabel", () => {
  it("capitalises words and keeps acronyms", () => {
    expect(auditFieldLabel("entry_date")).toBe("Entry Date");
    expect(auditFieldLabel("student_cnic")).toBe("Student CNIC");
    expect(auditFieldLabel("aiou_fee")).toBe("AIOU Fee");
    expect(auditFieldLabel("id")).toBe("ID");
  });
});

describe("formatAuditValue", () => {
  it("shows empty values as a dash", () => {
    expect(formatAuditValue("note", null)).toBe("—");
    expect(formatAuditValue("note", "")).toBe("—");
    expect(formatAuditValue("note", undefined)).toBe("—");
  });
  it("formats money keys as rupees", () => {
    expect(formatAuditValue("amount", 85000)).toBe("Rs 85,000");
    expect(formatAuditValue("student_fee", 7500)).toBe("Rs 7,500");
    expect(formatAuditValue("discount", -500)).toBe("−Rs 500");
    expect(formatAuditValue("count", 12)).toBe("12");
  });
  it("formats booleans", () => {
    expect(formatAuditValue("is_active", true)).toBe("Yes");
    expect(formatAuditValue("is_active", false)).toBe("No");
  });
  it("formats dates and timestamps in keys that look like dates", () => {
    expect(formatAuditValue("entry_date", "2026-08-10")).toBe("10 Aug 2026");
    expect(formatAuditValue("voided_at", "2026-08-10T09:30:00+05:00")).toContain("10 Aug 2026");
    expect(formatAuditValue("note", "2026-08-10")).toBe("2026-08-10");
  });
  it("truncates very long text", () => {
    const long = "x".repeat(100);
    const out = formatAuditValue("note", long);
    expect(out.length).toBeLessThan(long.length);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("diffAuditRows", () => {
  it("returns only changed fields, sorted, without updated_at", () => {
    const diff = diffAuditRows(
      { name: "Ali", status: "pending", updated_at: "1", amount: 100 },
      { name: "Ali", status: "confirmed", updated_at: "2", amount: 100 },
    );
    expect(diff).toEqual([{ field: "status", before: "pending", after: "confirmed" }]);
  });
  it("treats missing rows as empty", () => {
    expect(diffAuditRows(null, { a: 1 })).toEqual([{ field: "a", before: undefined, after: 1 }]);
    expect(diffAuditRows({ a: 1 }, null)).toEqual([{ field: "a", before: 1, after: undefined }]);
  });
});

describe("auditHighlights", () => {
  it("prefers telling fields and caps the count", () => {
    const row: Record<string, unknown> = { id: "x", full_name: "Sara", status: "active", a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7 };
    const out = auditHighlights(row);
    expect(out[0]).toEqual({ field: "Full Name", text: "Sara" });
    expect(out.length).toBeLessThanOrEqual(6);
  });
  it("returns nothing for a missing row", () => {
    expect(auditHighlights(null)).toEqual([]);
  });
});

describe("describeAudit", () => {
  it("describes an update with before and after", () => {
    const d = describeAudit({
      action: "update",
      oldRow: { amount: 1000, status: "pending" },
      newRow: { amount: 1500, status: "pending" },
    });
    expect(d.actionLabel).toBe("Updated");
    expect(d.lines).toEqual(["Amount: Rs 1,000 → Rs 1,500"]);
  });
  it("describes an insert with highlights", () => {
    const d = describeAudit({
      action: "insert",
      oldRow: null,
      newRow: { full_name: "Sara", role: "assistant", is_active: true },
    });
    expect(d.actionLabel).toBe("Added");
    expect(d.lines).toContain("Full Name: Sara");
    expect(d.lines).toContain("Role: assistant");
    expect(d.lines).toContain("Is Active: Yes");
  });
  it("describes a delete", () => {
    const d = describeAudit({ action: "delete", oldRow: { name: "Old" }, newRow: null });
    expect(d.actionLabel).toBe("Removed");
    expect(d.lines).toContain("Name: Old");
  });
});
