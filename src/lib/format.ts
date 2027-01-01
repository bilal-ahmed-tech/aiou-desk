/** Formatting for money and dates. Dates are always shown in Pakistan time. */

const TIME_ZONE = "Asia/Karachi";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 85000 becomes "85,000". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** 85000 becomes "Rs 85,000". A negative amount shows a minus sign: "−Rs 2,000". */
export function formatRupees(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}Rs ${numberFormat.format(Math.abs(value))}`;
}

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function pakistanDateParts(moment: Date): DateParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(moment);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day") };
}

function showDate({ year, month, day }: DateParts): string {
  return `${String(day).padStart(2, "0")} ${MONTHS[month - 1] ?? ""} ${year}`;
}

/** Today's date in Pakistan as "2026-12-06". */
export function todayInPakistan(now: Date = new Date()): string {
  const { year, month, day } = pakistanDateParts(now);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * "2026-08-10" or a full timestamp becomes "10 Aug 2026".
 * A plain date is shown as it is, with no time zone shift.
 */
export function formatDate(value: string | Date): string {
  if (typeof value === "string") {
    const match = DATE_ONLY.exec(value);
    if (match) {
      return showDate({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
    }
  }
  return showDate(pakistanDateParts(new Date(value)));
}

/** "3:45 PM" in Pakistan time. */
export function formatTime(value: string | Date): string {
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value));
  // Newer systems put a narrow no-break space before AM/PM. Use a normal space.
  return time.replace(/[\u202f\u00a0]/g, " ");
}

/** "10 Aug 2026, 3:45 PM" in Pakistan time. */
export function formatDateTime(value: string | Date): string {
  const moment = new Date(value);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(moment);
  // Newer systems put a narrow no-break space before AM/PM. Use a normal space.
  return `${showDate(pakistanDateParts(moment))}, ${time.replace(/[  ]/g, " ")}`;
}
