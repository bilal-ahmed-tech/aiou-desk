import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { limitResponse } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /students/<id>/export : everything held about one student as a JSON file. Owner only.
 * For when a student asks what is kept about them. Saved passwords are never included, and the
 * uploaded files are listed by name only.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (user === null) return new NextResponse("Sign in first.", { status: 401 });
  if (user.role !== "owner" || !user.isActive) return new NextResponse("Only the owner can export.", { status: 403 });
  const limited = await limitResponse("download", user.id);
  if (limited) return limited;

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new NextResponse("Not found.", { status: 404 });

  const supabase = await createClient();
  const student = await supabase.from("students").select("*").eq("id", id).maybeSingle();
  if (student.error) return new NextResponse("Could not load the student.", { status: 500 });
  if (student.data === null) return new NextResponse("Not found.", { status: 404 });

  const [education, documents, admissions] = await Promise.all([
    supabase.from("student_education").select("*").eq("student_id", id),
    supabase.from("documents").select("id, category, other_name, original_name, mime_type, size_bytes, created_at, replaced_at").eq("student_id", id),
    supabase.from("admissions").select("*").eq("student_id", id),
  ]);
  const admissionIds = (admissions.data ?? []).map((a) => a.id);
  const [fees, payments, refunds, objections, followUps] = await Promise.all([
    supabase.from("fee_items").select("*").in("admission_id", admissionIds),
    supabase.from("payments").select("*").in("admission_id", admissionIds),
    supabase.from("refunds").select("*").in("admission_id", admissionIds),
    supabase.from("objections").select("*").in("admission_id", admissionIds),
    supabase.from("follow_ups").select("*").in("admission_id", admissionIds),
  ]);

  const failed = [education, documents, admissions, fees, payments, refunds, objections, followUps].some((r) => r.error);
  if (failed) return new NextResponse("Some of the records could not be loaded. Try again.", { status: 500 });

  const body = {
    exportedAt: new Date().toISOString(),
    student: student.data,
    education: education.data,
    documents: documents.data,
    admissions: admissions.data,
    fees: fees.data,
    payments: payments.data,
    refunds: refunds.data,
    objections: objections.data,
    followUps: followUps.data,
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="student-${id.slice(0, 8)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
