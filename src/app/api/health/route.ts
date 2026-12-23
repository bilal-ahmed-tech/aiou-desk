/**
 * A public "is the app up" check for uptime monitors. It returns no data about anyone and
 * touches no database, so it is safe to leave open. Public on purpose; see the route guard test.
 */
export function GET() {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
