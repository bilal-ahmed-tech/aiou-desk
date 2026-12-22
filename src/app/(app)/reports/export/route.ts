import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { loadYearReport, toCsv } from "@/lib/reports";
import { limitResponse } from "@/lib/rate-limit";

/** GET /reports/export?year=2026 : the year as a spreadsheet file. Owner only. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (user === null) return new NextResponse("Sign in first.", { status: 401 });
  if (user.role !== "owner" || !user.isActive) return new NextResponse("Only the owner can export.", { status: 403 });
  const limited = await limitResponse("download", user.id);
  if (limited) return limited;

  const asked = Number(request.nextUrl.searchParams.get("year"));
  if (!Number.isInteger(asked) || asked < 2020 || asked > 2100) {
    return new NextResponse("Choose a year between 2020 and 2100.", { status: 400 });
  }
  const result = await loadYearReport(asked);
  if (!result.ok) return new NextResponse(result.error, { status: 500 });

  // The byte order mark makes Excel read the file as UTF-8.
  return new NextResponse(`﻿${toCsv(result.data)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aiou-desk-${asked}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
