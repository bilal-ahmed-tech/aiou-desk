export const FREQUENCIES = ["off", "hourly", "daily", "weekly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  off: "Off",
  hourly: "Every hour",
  daily: "Every day",
  weekly: "Every week",
};

/**
 * Whether the "Every hour" choice can be used. Vercel's free plan runs a scheduled job once a day
 * at most, so hourly copies need Vercel Pro (or an outside scheduler). Switch this on, and set the
 * schedule in vercel.json to "0 * * * *", once the project is on a plan that allows it.
 */
export const HOURLY_AVAILABLE = false;

/** True when the owner may choose this frequency today. */
export function isFrequencyAvailable(frequency: Frequency): boolean {
  return frequency !== "hourly" || HOURLY_AVAILABLE;
}

const MS: Record<Exclude<Frequency, "off">, number> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

/** How long one copy is meant to last. Null when copying is off. */
export function intervalMs(frequency: Frequency): number | null {
  return frequency === "off" ? null : MS[frequency];
}

export function isFrequency(value: string): value is Frequency {
  return FREQUENCIES.some((f) => f === value);
}

/** True when a sync should run now. A 5 minute margin stops an hourly job being skipped by a slightly early trigger. */
export function isDue(frequency: Frequency, lastSyncedAt: string | null, now: Date): boolean {
  if (frequency === "off") return false;
  if (lastSyncedAt === null) return true;
  const last = Date.parse(lastSyncedAt);
  if (Number.isNaN(last)) return true;
  return now.getTime() - last >= MS[frequency] - 5 * 60 * 1000;
}

/** Accepts a full Google Sheets link or just the id, and returns the id, or null when it is not one. */
export function parseSheetId(input: string): string | null {
  const text = input.trim();
  const fromUrl = /\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/.exec(text);
  const id = fromUrl?.[1] ?? text;
  return /^[A-Za-z0-9_-]{20,}$/.test(id) ? id : null;
}
