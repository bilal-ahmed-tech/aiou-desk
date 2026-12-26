import { createAdminClient } from "@/lib/supabase/admin";

/** Words that must never be stored: anything that looks like a CNIC, a phone number or an email. */
export function scrub(message: string): string {
  return message
    .replace(/\b\d{5}-?\d{7}-?\d\b/g, "[cnic]")
    .replace(/(\+?92|0)?3\d{2}[-\s]?\d{7}\b/g, "[phone]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .slice(0, 300);
}

let windowStart = 0;
let inWindow = 0;
const MAX_PER_MINUTE = 20;

/** True while this server instance has written fewer than 20 errors this minute. */
export function underLimit(now: number): boolean {
  if (now - windowStart > 60_000) {
    windowStart = now;
    inWindow = 0;
  }
  inWindow += 1;
  return inWindow <= MAX_PER_MINUTE;
}

/**
 * Saves one line to the owner's Problems page. Best effort: if it cannot be saved (no service role
 * key, database down) it does nothing, because the error log must never cause an error of its own.
 */
export async function recordError(entry: {
  route: string;
  kind: string;
  message: string;
  digest?: string | undefined;
}): Promise<void> {
  try {
    if (!underLimit(Date.now())) return;
    const admin = createAdminClient();
    if (admin === null) return;
    await admin.rpc("log_app_error", {
      p_route: entry.route,
      p_kind: entry.kind,
      p_message: scrub(entry.message),
      ...(entry.digest ? { p_digest: entry.digest } : {}),
    });
  } catch {
    // Nothing more to do.
  }
}

/** The time this many hours ago, as text the database understands. */
export function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}
