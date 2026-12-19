import { describe, expect, it } from "vitest";
import { accessReason } from "@/lib/access-reason";

describe("accessReason", () => {
  it("says turned off when an account that has a role is inactive", () => {
    expect(accessReason({ role: "assistant", isActive: false })).toBe("turned-off");
    expect(accessReason({ role: "owner", isActive: false })).toBe("turned-off");
  });
  it("says no role when there is no role, whether or not the account looks active", () => {
    expect(accessReason({ role: null, isActive: true })).toBe("no-role");
    // A person with no profile at all has no role and reads as inactive: still "not set up yet".
    expect(accessReason({ role: null, isActive: false })).toBe("no-role");
  });
  it("says ok for an active person with a role", () => {
    expect(accessReason({ role: "owner", isActive: true })).toBe("ok");
  });
});
