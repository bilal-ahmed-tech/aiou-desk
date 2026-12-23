import { FREQUENCY_LABELS, intervalMs, isFrequency } from "@/lib/backup-schedule";

/** How worried the owner should be. Drives colour and icon, but the words always say the same thing. */
export type Tone = "ok" | "warn" | "danger" | "neutral";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "5 minutes ago", "3 hours ago", "yesterday", "4 days ago". Future times read as "just now". */
export function timeAgo(then: Date | string, now: Date): string {
  const diff = now.getTime() - new Date(then).getTime();
  if (Number.isNaN(diff) || diff < MINUTE) return "just now";
  if (diff < HOUR) {
    const n = Math.floor(diff / MINUTE);
    return `${n} minute${n === 1 ? "" : "s"} ago`;
  }
  if (diff < DAY) {
    const n = Math.floor(diff / HOUR);
    return `${n} hour${n === 1 ? "" : "s"} ago`;
  }
  if (diff < 2 * DAY) return "yesterday";
  if (diff < 14 * DAY) return `${Math.floor(diff / DAY)} days ago`;
  if (diff < 60 * DAY) return `${Math.floor(diff / (7 * DAY))} weeks ago`;
  return `${Math.floor(diff / (30 * DAY))} months ago`;
}

/** The exact time in Pakistan, for the tooltip and the small print. */
export function formatPkt(value: Date | string): string {
  return new Date(value).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
}

/** "312 MB", "1.5 GB". Storage sizes read in MB until they pass 1 GB. */
export function formatStorage(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return bytes <= 0 ? "0 MB" : "Under 1 MB";
  if (mb < 1024) return `${mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
  const gb = mb / 1024;
  return `${Math.round(gb * 100) / 100} GB`;
}

export interface StorageView {
  percent: number;
  tone: Tone;
  used: string;
  limit: string;
  left: string;
  /** Said only when it needs attention. */
  message: string | null;
}

export function storageView(usedBytes: number, limitBytes: number): StorageView {
  const safeLimit = limitBytes > 0 ? limitBytes : 1;
  const raw = (usedBytes / safeLimit) * 100;
  const percent = Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
  const tone: Tone = raw >= 95 ? "danger" : raw >= 80 ? "warn" : "ok";
  let message: string | null = null;
  if (raw >= 100) message = "Storage is full. New uploads will fail until you free space or move to a bigger plan.";
  else if (raw >= 95) message = "Storage is almost full. New uploads may fail soon.";
  else if (raw >= 80) message = "Storage is getting full. Plan to free space or move to a bigger plan.";
  return {
    percent,
    tone,
    used: formatStorage(usedBytes),
    limit: formatStorage(safeLimit),
    left: formatStorage(Math.max(0, safeLimit - usedBytes)),
    message,
  };
}

export interface BackupInput {
  sheetId: string | null;
  frequency: string;
  lastOk: boolean | null;
  lastStatus: string | null;
  lastSyncedAt: string | null;
}

export interface BackupView {
  tone: Tone;
  headline: string;
  detail: string;
  action: { label: string; href: string } | null;
  /** True when someone must act now, so it is announced to screen readers straight away. */
  urgent: boolean;
}

/** One sentence about the Google Sheet copy, chosen from what the app knows. The first match wins. */
export function backupView(input: BackupInput, now: Date): BackupView {
  const frequency = isFrequency(input.frequency) ? input.frequency : "off";
  const last = input.lastSyncedAt;
  const goodCopy = last === null ? "There is no good copy yet." : `The last good copy was ${timeAgo(last, now)}.`;

  if (input.lastOk === false) {
    const why = input.lastStatus ? `${input.lastStatus} ` : "";
    return {
      tone: "danger",
      headline: "The last backup failed",
      detail: `${why}${goodCopy}`,
      action: { label: "Try again", href: "/backup" },
      urgent: true,
    };
  }
  if (input.sheetId === null) {
    return {
      tone: "neutral",
      headline: "No Google Sheet copy set up",
      detail: "Your records live only in AIOU Desk. Set up a sheet, or download a copy now and then.",
      action: { label: "Set up backup", href: "/backup" },
      urgent: false,
    };
  }
  if (last === null) {
    return {
      tone: "warn",
      headline: "Waiting for the first backup",
      detail:
        frequency === "off"
          ? "A sheet is saved but automatic copying is off. Use Copy now on the Backup page."
          : `It will copy ${FREQUENCY_LABELS[frequency].toLowerCase()}. You can copy now from the Backup page.`,
      action: { label: "Copy now", href: "/backup" },
      urgent: false,
    };
  }
  const interval = intervalMs(frequency);
  const age = now.getTime() - new Date(last).getTime();
  if (interval !== null && age > 2 * interval) {
    return {
      tone: "warn",
      headline: "The backup is late",
      detail: `The last copy was ${timeAgo(last, now)}, but it should run ${FREQUENCY_LABELS[frequency].toLowerCase()}. Check the scheduler.`,
      action: { label: "Copy now", href: "/backup" },
      urgent: false,
    };
  }
  return {
    tone: interval === null ? "neutral" : "ok",
    headline: `Last backup ${timeAgo(last, now)}`,
    detail: `${formatPkt(last)}. ${interval === null ? "Automatic copying is off." : `Copies ${FREQUENCY_LABELS[frequency].toLowerCase()}.`}`,
    action: null,
    urgent: false,
  };
}
