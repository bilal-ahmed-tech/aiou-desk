import { formatRupees } from "@/lib/format";

/** The message that asks for a balance that is due. Plain words, no agency name. */
export function reminderMessage(input: {
  studentName: string;
  programmeName: string;
  amountDue: number;
}): string {
  return (
    `Assalam o Alaikum ${input.studentName}, this is a gentle reminder that ${formatRupees(input.amountDue)} ` +
    `is due for ${input.programmeName}. Please pay when you can and send us the proof of payment. Thank you.`
  );
}

/** The message that confirms a payment that was received. */
export function receivedMessage(input: {
  studentName: string;
  programmeName: string;
  amount: number;
  receiptNo: string;
  balance: number;
}): string {
  const rest =
    input.balance > 0 ? `Balance still due: ${formatRupees(input.balance)}.` : "Nothing is due now.";
  return (
    `Assalam o Alaikum ${input.studentName}, we received ${formatRupees(input.amount)} for ` +
    `${input.programmeName}. Receipt number ${input.receiptNo}. ${rest} Thank you.`
  );
}
