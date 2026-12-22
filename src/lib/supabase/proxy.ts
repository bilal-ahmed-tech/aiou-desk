/**
 * Keeps the Supabase sign-in fresh. Called by `src/proxy.ts` (the Next.js 16
 * replacement for middleware) on every page request.
 *
 * Server Components cannot write cookies, so the refreshed sign-in cookies are
 * written here: onto the request (so the page sees them) and onto the response
 * (so the browser keeps them).
 *
 * This is only a first check. Each page still checks who is signed in on the server.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@db/types/database.types";
import { supabaseEnv } from "@/lib/env";

/** Pages a signed-out person may open. "/" is the public home page and matches only itself. */
/**
 * Open without a sign-in. /backup/cron is open to the scheduler, which proves itself with a secret.
 * /api/health only says "ok". The last four are what search engines and browsers fetch on their own:
 * robots.txt, the sitemap, the web app manifest and the share-card picture.
 */
const PUBLIC_PATHS = [
  "/login",
  "/forgot-password",
  "/backup/cron",
  "/api/health",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/opengraph-image",
];

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const { url, publishableKey } = supabaseEnv();
  const supabase = createServerClient<Database>(
    url,
    publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Do not run other code between creating the client and this call.
  // getClaims() refreshes the token when it is about to expire.
  const { data } = await supabase.auth.getClaims();
  const signedIn = data !== null;

  const { pathname } = request.nextUrl;
  const isPublic =
    pathname === "/" || PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (!signedIn && !isPublic) {
    const redirect = NextResponse.redirect(new URL("/login", request.url));
    // Keep any cookies the refresh just set.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}
