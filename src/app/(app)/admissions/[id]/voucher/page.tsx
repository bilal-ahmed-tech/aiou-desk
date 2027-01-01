import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { VoucherBuilder } from "@/components/admission/voucher-builder";
import { createClient } from "@/lib/supabase/server";
import { requireActiveUser } from "@/lib/auth";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { todayInPakistan } from "@/lib/format";
import { DEFAULT_PAID_TO } from "@/lib/voucher";
import { InlineError } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Fee voucher" };

export default async function VoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const [, { id }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [result, settings, snapshots] = await Promise.all([
    loadAdmissionDetail(id),
    supabase.from("settings").select("teacher_name, teacher_phone").eq("id", true).maybeSingle(),
    supabase.from("voucher_snapshots").select("copy").eq("admission_id", id).eq("kind", "fee_voucher"),
  ]);
  const paidTo = settings.data?.teacher_name.trim() ? settings.data.teacher_name.trim() : DEFAULT_PAID_TO;
  if (!result.ok) {
    if ("notFound" in result) notFound();
    return (
      <InlineError>
        {result.error}
      </InlineError>
    );
  }
  const printedBefore = { student: 0, office: 0 };
  for (const row of snapshots.data ?? []) {
    if (row.copy === "office") printedBefore.office += 1;
    else printedBefore.student += 1;
  }
  return (
    <VoucherBuilder
      detail={result.data}
      today={todayInPakistan(new Date())}
      initialPaidTo={paidTo}
      issuedBy={{ teacherName: paidTo, teacherPhone: settings.data?.teacher_phone ?? "" }}
      printedBefore={printedBefore}
    />
  );
}
