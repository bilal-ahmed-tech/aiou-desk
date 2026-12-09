import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AdmissionFacts,
  FeesTable,
  MoneyTiles,
  ObjectionsList,
  PaymentsTable,
} from "@/components/admission/admission-sections";
import { RecordPayment } from "@/components/admission/payment-actions";
import { todayInPakistan } from "@/lib/format";
import { requireActiveUser } from "@/lib/auth";
import { loadAdmissionDetail } from "@/lib/admission-detail";

export const metadata: Metadata = { title: "Admission" };

export default async function AdmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  const result = await loadAdmissionDetail(id);
  if (!result.ok) {
    if ("notFound" in result) notFound();
    return (
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        {result.error}
      </p>
    );
  }
  const detail = result.data;

  return (
    <div className="space-y-6">
      <header>
        <Link href="/" className="text-sm text-neutral-600 underline-offset-2 hover:underline">
          Back to the dashboard
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">{detail.header.studentName}</h1>
        <p className="mt-1 text-sm text-neutral-600">{detail.header.programmeName}</p>
      </header>

      <MoneyTiles detail={detail} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <AdmissionFacts detail={detail} />
          <ObjectionsList detail={detail} />
        </div>
        <div className="space-y-6">
          <FeesTable detail={detail} />
          <PaymentsTable
            detail={detail}
            canVoid={user.role === "owner"}
            actions={
              <RecordPayment
                admissionId={detail.header.id}
                today={todayInPakistan(new Date())}
                balance={detail.money.balance}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
