/**
 * Payment methods. The `value` must match the `payment_method` type in the database.
 * The banks and wallets are the ones AIOU lists for paying fees.
 */

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", kind: "cash" },
  { value: "abl", label: "ABL", kind: "bank" },
  { value: "mcb", label: "MCB", kind: "bank" },
  { value: "fwbl", label: "FWBL", kind: "bank" },
  { value: "nbp", label: "NBP", kind: "bank" },
  { value: "upaisa", label: "Upaisa", kind: "wallet" },
  { value: "easypaisa", label: "Easypaisa", kind: "wallet" },
  { value: "jazzcash", label: "JazzCash", kind: "wallet" },
  { value: "one_link", label: "1-Link", kind: "wallet" },
  { value: "other", label: "Other", kind: "other" },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export function paymentMethodLabel(value: string): string {
  return PAYMENT_METHODS.find((method) => method.value === value)?.label ?? value;
}
