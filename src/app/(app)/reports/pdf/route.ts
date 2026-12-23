import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse, type NextRequest } from "next/server";
import { YearReportPdf } from "@/components/reports/year-report-pdf";
import { getCurrentUser } from "@/lib/auth";
import { issuedByLine, loadYearReport, pdfFileName } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";
import { limitResponse } from "@/lib/rate-limit";

/** GET /reports/pdf?year=2026 : the year report as a PDF file. Owner only. */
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

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("business_name, teacher_name, teacher_phone")
    .eq("id", true)
    .maybeSingle();

  const doc = createElement(YearReportPdf, {
    report: result.data,
    issuedBy: issuedByLine({
      businessName: settings?.business_name ?? null,
      teacherName: settings?.teacher_name ?? null,
      teacherPhone: settings?.teacher_phone ?? null,
    }),
  });
  // The document component's own props are not DocumentProps; the PDF renderer accepts any element tree.
  const buffer = await renderToBuffer(doc as unknown as Parameters<typeof renderToBuffer>[0]);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(asked)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
