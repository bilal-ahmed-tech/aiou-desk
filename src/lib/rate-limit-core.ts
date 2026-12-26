import { createHash } from "node:crypto";

/**
 * How many tries each kind of action gets in a time window. Windows are fixed: the count starts
 * again when the window ends. Numbers are generous for real staff (a few people sharing one office
 * address) and tight for guessing. The database accepts limits from 1 to 10000 and windows from
 * 1 second to a day; the unit test keeps these inside that.
 */
export const RULES = {
  /** Sign-in attempts from one address, whatever email is typed. */
  loginIp: { limit: 20, windowSeconds: 600 },
  /** Sign-in attempts for one email from one address. Per address, so a stranger cannot lock the owner out. */
  loginPair: { limit: 6, windowSeconds: 600 },
  /** Recovery-code attempts from one address, whatever email is typed (the database also locks each email). */
  recoverIp: { limit: 10, windowSeconds: 900 },
  /** Changing your own password. */
  passwordChange: { limit: 5, windowSeconds: 600 },
  /** Showing a student's saved portal password. */
  revealPassword: { limit: 20, windowSeconds: 600 },
  /** Uploading a document. */
  upload: { limit: 40, windowSeconds: 600 },
  /** Downloading a backup, a CSV or a PDF report. */
  download: { limit: 10, windowSeconds: 600 },
  /** Importing students from a file. */
  import: { limit: 5, windowSeconds: 600 },
  /** Pressing Sync now (the Google Sheets API has its own quota). */
  syncNow: { limit: 6, windowSeconds: 600 },
  /** Adding, switching off or resetting a team member. */
  teamChange: { limit: 15, windowSeconds: 600 },
  /** Entering or setting up the six-digit code for two-step sign-in. */
  twoStep: { limit: 10, windowSeconds: 600 },
  /** Opening a stored document or photo. */
  fileView: { limit: 120, windowSeconds: 60 },
} as const;

export type RuleName = keyof typeof RULES;

/**
 * The name of the counter row. The identity (an address, an email, a user id) is hashed, so the
 * table never holds one, and the name stays short whatever the identity is.
 */
export function bucketFor(rule: RuleName, identity: string): string {
  const hash = createHash("sha256").update(identity.trim().toLowerCase()).digest("hex").slice(0, 40);
  return `${rule}:${hash}`;
}

/**
 * The visitor's address from the proxy headers. Vercel sets both and replaces anything the visitor
 * sent, so the first value is the real one there. Behind another proxy, make sure it does the same.
 */
export function firstIp(realIp: string | null, forwardedFor: string | null): string {
  const candidate = (realIp ?? "").trim() || (forwardedFor ?? "").split(",")[0]?.trim() || "";
  return candidate.length > 0 && candidate.length <= 64 ? candidate : "unknown";
}

/** "30 seconds", "1 minute", "5 minutes". */
export function waitText(seconds: number): string {
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const m = Math.ceil(s / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}

export function tooManyMessage(retryAfterSeconds: number): string {
  return `Too many tries. Please wait ${waitText(retryAfterSeconds)} and try again.`;
}
