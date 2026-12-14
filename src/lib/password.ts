import { randomInt } from "node:crypto";
import { z } from "zod";

/** No 0/O, 1/I/l or other letters people mix up when they read a password out or type it from a screen. */
const TEMP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** Recovery codes are typed from paper: capitals and digits only, nothing easily confused. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function pick(alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[randomInt(alphabet.length)];
  return out;
}

/** A temporary password such as "Kq7m-Xw2R-9bNt": 12 random characters in groups of four. */
export function generateTempPassword(): string {
  return [pick(TEMP_ALPHABET, 4), pick(TEMP_ALPHABET, 4), pick(TEMP_ALPHABET, 4)].join("-");
}

/** Eight single-use recovery codes such as "K7M2Q-9XWRT" (10 characters, about 50 bits each). */
export function generateRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () => `${pick(CODE_ALPHABET, 5)}-${pick(CODE_ALPHABET, 5)}`);
}

/** The rule for a password someone chooses for themselves. */
export const newPasswordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Use 72 characters or fewer.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use letters and at least one number.");

export const TEMP_PASSWORD_HOURS = 24;
