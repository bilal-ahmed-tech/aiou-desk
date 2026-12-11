import { describe, expect, it } from "vitest";
import { CATEGORY_NAME_MAX, categoryNameError, cleanCategoryName } from "@/components/ledger/category-utils";

describe("cleanCategoryName", () => {
  it("trims surrounding space", () => {
    expect(cleanCategoryName("  Rent  ")).toBe("Rent");
    expect(cleanCategoryName("   ")).toBe("");
  });
});

describe("categoryNameError", () => {
  it("rejects an empty name", () => {
    expect(categoryNameError("")).toBe("Enter a name.");
  });
  it("accepts a normal name", () => {
    expect(categoryNameError("Other work")).toBeNull();
  });
  it("rejects names that are too long", () => {
    expect(categoryNameError("x".repeat(CATEGORY_NAME_MAX + 1))).not.toBeNull();
    expect(categoryNameError("x".repeat(CATEGORY_NAME_MAX))).toBeNull();
  });
});
