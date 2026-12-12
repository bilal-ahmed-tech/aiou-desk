import { describe, expect, it } from "vitest";
import { navFor, navGroupsFor } from "@/lib/nav";

describe("navGroupsFor", () => {
  it("gives the owner all three sections in order", () => {
    const groups = navGroupsFor("owner");
    expect(groups.map((g) => g.id)).toEqual(["work", "money", "admin"]);
  });

  it("hides the Admin section from an assistant", () => {
    const groups = navGroupsFor("assistant");
    expect(groups.map((g) => g.id)).toEqual(["work", "money"]);
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).not.toContain("/team");
    expect(hrefs).not.toContain("/settings");
    expect(hrefs).not.toContain("/reports");
  });

  it("lists every page once, so nothing is lost by grouping", () => {
    for (const role of ["owner", "assistant"] as const) {
      const flat = navGroupsFor(role).flatMap((g) => g.items.map((i) => i.href));
      expect([...flat].sort()).toEqual(navFor(role).map((i) => i.href).sort());
    }
  });
});
