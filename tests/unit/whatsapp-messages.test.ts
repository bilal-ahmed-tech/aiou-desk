import { describe, expect, it } from "vitest";
import { whatsappMessageUrl } from "@/lib/identity";
import { receivedMessage, reminderMessage } from "@/lib/whatsapp-messages";

describe("WhatsApp messages", () => {
  it("asks for the amount that is due", () => {
    const text = reminderMessage({ studentName: "Ayesha Khan", programmeName: "Matric", amountDue: 5500 });
    expect(text).toContain("Ayesha Khan");
    expect(text).toContain("5,500");
    expect(text).toContain("Matric");
  });

  it("confirms a payment and says what is left", () => {
    const base = { studentName: "Ayesha Khan", programmeName: "Matric", amount: 2000, receiptNo: "R-0007" };
    expect(receivedMessage({ ...base, balance: 3500 })).toContain("3,500");
    expect(receivedMessage({ ...base, balance: 0 })).toContain("Nothing is due now");
    expect(receivedMessage({ ...base, balance: 0 })).toContain("R-0007");
  });

  it("builds a link with the message already typed", () => {
    const url = whatsappMessageUrl("+923001234567", "Hello & thanks");
    expect(url).toBe("https://wa.me/923001234567?text=Hello%20%26%20thanks");
  });
});
