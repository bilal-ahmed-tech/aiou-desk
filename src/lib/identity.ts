/** CNIC and phone number handling. Saved values are always in the normal form. */

// CNIC / B-Form -------------------------------------------------------------

/** "31201-1234567-1" becomes "3120112345671". */
export function normalizeCnic(input: string): string {
  return input.replace(/\D/g, "");
}

/** A CNIC or B-Form number has 13 digits. */
export function isValidCnic(input: string): boolean {
  const digits = normalizeCnic(input);
  return /^\d{13}$/.test(digits) && !/^0+$/.test(digits);
}

/** "3120112345671" becomes "31201-1234567-1". Other input is returned as it is. */
export function formatCnic(input: string): string {
  const digits = normalizeCnic(input);
  if (digits.length !== 13) return input;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

/**
 * What a CNIC box shows while someone types: digits only, never more than 13,
 * with the dashes added as the number grows ("31201-1234567-1").
 */
export function limitCnic(input: string): string {
  const digits = normalizeCnic(input).slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

/** Keeps only the characters a phone number may hold, at most 16 of them. */
export function limitPhone(input: string): string {
  return input.replace(/[^\d+\s-]/g, "").slice(0, 16);
}

// Phone ---------------------------------------------------------------------

/**
 * Turns what the teacher typed into the saved form, "+923001234567".
 * Accepts 0300-1234567, 03001234567, 3001234567, 923001234567, 00923001234567 and +92 300 1234567.
 * Returns null when the number cannot be understood.
 */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (digits === "") return null;

  if (trimmed.startsWith("+")) {
    return digits.length >= 10 && digits.length <= 15 ? `+${digits}` : null;
  }
  if (digits.startsWith("0092")) digits = digits.slice(2);
  if (digits.startsWith("92") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && (digits.length === 10 || digits.length === 11)) {
    return `+92${digits.slice(1)}`;
  }
  if (digits.startsWith("3") && digits.length === 10) return `+92${digits}`;
  return null;
}

export function isValidPhone(input: string): boolean {
  return normalizePhone(input) !== null;
}

/** "+923001234567" becomes "0300-1234567". Other numbers are returned as they are. */
export function formatPhone(phone: string): string {
  const match = /^\+92(3\d{2})(\d{7})$/.exec(phone);
  if (!match) return phone;
  return `0${match[1]}-${match[2]}`;
}

/** The number to use for WhatsApp, or null when the student has none. */
export function resolveWhatsapp(
  mode: "same_as_phone" | "different" | "none",
  phone: string,
  whatsappNumber: string | null,
): string | null {
  if (mode === "none") return null;
  if (mode === "same_as_phone") return phone;
  return whatsappNumber;
}

/** A link that opens a WhatsApp chat with a saved number. */
export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

/** A WhatsApp link that opens the chat with a message already typed. */
export function whatsappMessageUrl(phone: string, message: string): string {
  return `${whatsappUrl(phone)}?text=${encodeURIComponent(message)}`;
}
