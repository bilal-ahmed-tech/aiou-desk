import { describe, expect, it } from "vitest";
import { friendlyError } from "@/lib/errors";

describe("friendlyError wording", () => {
  it("says cancel where the database says void", () => {
    expect(friendlyError({ code: "P0001", message: "Payment not found, or it is already voided." }).message).toBe(
      "Payment not found, or it is already cancelled.",
    );
    expect(friendlyError({ code: "P0001", message: "Payments are never deleted. Void the payment instead." }).message).toBe(
      "Payments are never deleted. Cancel the payment instead.",
    );
    expect(friendlyError({ code: "42501", message: "Only the owner can void a payment." }).message).toBe(
      "Only the owner can cancel a payment.",
    );
  });

  it("leaves other messages alone", () => {
    expect(friendlyError({ code: "P0001", message: "Give a reason." }).message).toBe("Give a reason.");
  });
});
