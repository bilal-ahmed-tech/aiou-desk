/**
 * Session-refresh helper for Next.js 16 route handlers.
 *
 * Next.js 16 does not use middleware.ts for session management.
 * Instead, call `updateSession(request)` from a route handler
 * (e.g. app/auth/session/route.ts) to refresh the Supabase auth cookie.
 *
 * Uses the standard Web `Request` / `Response` API — no NextRequest or NextResponse.
 */
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@db/types/database.types";

function parseCookies(cookieHeader: string | null): Array<{ name: string; value: string }> {
  if (!cookieHeader) return [];
  return cookieHeader.split(";").flatMap((pair) => {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) return [];
    const name = pair.slice(0, eqIndex).trim();
    const value = pair.slice(eqIndex + 1).trim();
    return name ? [{ name, value }] : [];
  });
}

function serializeCookie(
  name: string,
  value: string,
  options?: {
    path?: string;
    maxAge?: number;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: string;
  },
): string {
  let str = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
  if (options?.path) str += `; Path=${options.path}`;
  if (options?.maxAge != null) str += `; Max-Age=${options.maxAge}`;
  if (options?.httpOnly) str += "; HttpOnly";
  if (options?.secure) str += "; Secure";
  if (options?.sameSite) str += `; SameSite=${options.sameSite}`;
  return str;
}

/**
 * Refreshes the Supabase session cookie and returns a Response.
 * Call this from a route handler, not from middleware.ts.
 *
 * @example
 * // app/auth/session/route.ts
 * import { updateSession } from "@/lib/supabase/proxy";
 * export async function GET(request: Request) {
 *   return updateSession(request);
 * }
 */
export async function updateSession(request: Request): Promise<Response> {
  // Collect cookies that @supabase/ssr wants to write.
  const cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }> =
    [];

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookies(request.headers.get("cookie"));
        },
        setAll(incoming) {
          cookiesToSet.push(...incoming);
        },
      },
    },
  );

  // getClaims() silently refreshes the token when it is about to expire.
  await supabase.auth.getClaims();

  // Build a plain Response so callers can forward it or merge it.
  const response = new Response(null, { status: 200 });
  for (const { name, value, options } of cookiesToSet) {
    response.headers.append(
      "Set-Cookie",
      serializeCookie(name, value, options as Parameters<typeof serializeCookie>[2]),
    );
  }
  return response;
}
