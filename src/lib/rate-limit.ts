import { headers } from "next/headers";
import { rateLimitEnabled } from "@/lib/env";
import { createAuthAdminClient } from "@/lib/supabase/auth-admin";
import { RULES, bucketFor, firstIp, tooManyMessage, type RuleName } from "@/lib/rate-limit-core";

export type LimitResult = { ok: true } | { ok: false; retryAfter: number };

let warned = false;
function warnOnce(why: string) {
  if (warned) return;
  warned = true;
  console.warn(`Rate limiting is not active: ${why}`);
}

/** The visitor's address (see firstIp). Call it only inside a request. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return firstIp(h.get("x-real-ip"), h.get("x-forwarded-for"));
}

/**
 * Counts one try for this rule and identity and says whether it is still allowed.
 *
 * The counter lives in the database and only the server's service-role key can reach it. When the
 * limiter cannot run (turned off for local checks, no service-role key, or the counter cannot be
 * reached) the try is allowed and a warning is logged once: a broken counter must not lock the
 * agency out of its own app. The sign-in itself, the recovery lockout and the database rules still apply.
 */
export async function checkLimit(rule: RuleName, identity: string): Promise<LimitResult> {
  if (!rateLimitEnabled()) return { ok: true };
  const admin = createAuthAdminClient();
  if (admin === null) {
    warnOnce("SUPABASE_SERVICE_ROLE_KEY is not set on this server.");
    return { ok: true };
  }
  const { limit, windowSeconds } = RULES[rule];
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_bucket: bucketFor(rule, identity),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  const row = data?.[0];
  if (error || !row) {
    warnOnce(`the counter could not be reached (${error?.message ?? "no answer"}).`);
    return { ok: true };
  }
  return row.allowed ? { ok: true } : { ok: false, retryAfter: row.retry_after };
}

/** For route handlers: null when the try is allowed, otherwise a ready 429 answer with Retry-After. */
export async function limitResponse(rule: RuleName, identity: string): Promise<Response | null> {
  const result = await checkLimit(rule, identity);
  if (result.ok) return null;
  return new Response(tooManyMessage(result.retryAfter), {
    status: 429,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": String(result.retryAfter), "Cache-Control": "no-store" },
  });
}

/** For server actions: null when the try is allowed, otherwise the sentence to show the person. */
export async function limitError(rule: RuleName, identity: string): Promise<string | null> {
  const result = await checkLimit(rule, identity);
  return result.ok ? null : tooManyMessage(result.retryAfter);
}
