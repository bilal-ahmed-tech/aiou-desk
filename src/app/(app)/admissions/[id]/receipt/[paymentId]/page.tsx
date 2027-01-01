import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ReceiptView } from "@/components/admission/receipt-view";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { requireActiveUser } from "@/lib/auth";
import { todayInPakistan } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PAID_TO } from "@/lib/voucher";
import { InlineError } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Payment receipt" };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string; paymentId: string }> }) {
  const [, { id, paymentId }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(paymentId).success) notFound();

  const supabase = await createClient();
  const [result, printed, settings] = await Promise.all([
    loadAdmissionDetail(id),
    supabase
      .from("voucher_snapshots")
      .select("print_count")
      .eq("payment_id", paymentId)
      .eq("kind", "receipt")
      .eq("copy", "student")
      .maybeSingle(),
    supabase.from("settings").select("teacher_name, teacher_phone").eq("id", true).maybeSingle(),
  ]);
  if (!result.ok) {
    if ("notFound" in result) notFound();
    return <InlineError>{result.error}</InlineError>;
  }
  const payment = result.data.payments.find((p) => p.id === paymentId);
  if (payment?.status !== "posted") notFound();

  const paidTo = settings.data?.teacher_name.trim() ? settings.data.teacher_name.trim() : DEFAULT_PAID_TO;
  return (
    <ReceiptView
      detail={result.data}
      payment={payment}
      today={todayInPakistan(new Date())}
      initialPaidTo={paidTo}
      issuedBy={{ teacherName: paidTo, teacherPhone: settings.data?.teacher_phone ?? "" }}
      printedBefore={printed.data?.print_count ?? 0}
    />
  );
}
