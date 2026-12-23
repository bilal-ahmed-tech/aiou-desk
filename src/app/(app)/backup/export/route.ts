import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDataset, loadDataset, tableToCsv, tableToJson } from "@/lib/backup";
import { todayInPakistan } from "@/lib/format";
import { limitResponse } from "@/lib/rate-limit";

/** GET /backup/export?set=students : one table as a CSV file, or JSON with &format=json. Owner only. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (user === null) return new NextResponse("Sign in first.", { status: 401 });
  if (user.role !== "owner" || !user.isActive) return new NextResponse("Only the owner can download a backup.", { status: 403 });
  const limited = await limitResponse("download", user.id);
  if (limited) return limited;

  const set = request.nextUrl.searchParams.get("set");
  if (!isDataset(set)) return new NextResponse("Choose a table to download.", { status: 400 });

  const result = await loadDataset(set);
  if (!result.ok) return new NextResponse(result.error, { status: 500 });

  const json = request.nextUrl.searchParams.get("format") === "json";
  const stamp = todayInPakistan(new Date());
  return new NextResponse(json ? tableToJson(result.headers, result.rows) : tableToCsv(result.headers, result.rows), {
    headers: {
      "Content-Type": json ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aiou-desk-${set}-${stamp}.${json ? "json" : "csv"}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
