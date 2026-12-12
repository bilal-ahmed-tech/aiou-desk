/** A fee's "pay the rest by" date, read against today. Pure, so screens and tests agree. */
import { formatDate } from "@/lib/format";

export type DueState =
  | { kind: "none" }
  | { kind: "upcoming"; days: number }
  | { kind: "today" }
  | { kind: "overdue"; days: number };

function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86_400_000);
}

/** Only a fee with something left to pay has a due state. Dates are Pakistan calendar dates. */
export function dueState(dueDate: string | null, remaining: number, today: string): DueState {
  if (dueDate === null || remaining <= 0) return { kind: "none" };
  const due = dayNumber(dueDate);
  const now = dayNumber(today);
  if (due === null || now === null) return { kind: "none" };
  const diff = due - now;
  if (diff > 0) return { kind: "upcoming", days: diff };
  if (diff === 0) return { kind: "today" };
  return { kind: "overdue", days: -diff };
}

/** "Pay by 20 Dec 2026", "Pay today", or "Overdue since 10 Dec 2026". Empty when there is nothing to say. */
export function dueText(dueDate: string | null, state: DueState): string {
  if (dueDate === null) return "";
  if (state.kind === "overdue") return `Overdue since ${formatDate(dueDate)}`;
  if (state.kind === "today") return "Pay today";
  if (state.kind === "upcoming") return `Pay by ${formatDate(dueDate)}`;
  return "";
}
