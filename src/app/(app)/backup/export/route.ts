import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDataset, loadDataset, tableToCsv } from "@/lib/backup";
import { todayInPakistan } from "@/lib/format";

/** GET /backup/export?set=students : one table as a CSV file. Owner only. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (user === null) return new NextResponse("Sign in first.", { status: 401 });
  if (user.role !== "owner" || !user.isActive) return new NextResponse("Only the owner can download a backup.", { status: 403 });

  const set = request.nextUrl.searchParams.get("set");
  if (!isDataset(set)) return new NextResponse("Choose a table to download.", { status: 400 });

  const result = await loadDataset(set);
  if (!result.ok) return new NextResponse(result.error, { status: 500 });

  return new NextResponse(tableToCsv(result.headers, result.rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aiou-desk-${set}-${todayInPakistan(new Date())}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
