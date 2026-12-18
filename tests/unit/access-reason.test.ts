import { describe, expect, it } from "vitest";
import { accessReason } from "@/lib/access-reason";

describe("accessReason", () => {
  it("says turned off when the account is inactive, even with a role", () => {
    expect(accessReason({ role: "assistant", isActive: false })).toBe("turned-off");
    expect(accessReason({ role: null, isActive: false })).toBe("turned-off");
  });
  it("says no role when the account is on but has no role", () => {
    expect(accessReason({ role: null, isActive: true })).toBe("no-role");
  });
  it("says ok for an active person with a role", () => {
    expect(accessReason({ role: "owner", isActive: true })).toBe("ok");
  });
});
