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
  RefundsSection,
} from "@/components/admission/admission-sections";
import {
  AddExtraFee,
  AddObjection,
  ChangeStatus,
  CheckControls,
} from "@/components/admission/workflow-dialogs";
import { Suspense } from "react";
import { CredentialsSection } from "@/components/admission/credentials-section";
import { AiouFeesSection } from "@/components/admission/aiou-fees-section";
import { DocumentsSection } from "@/components/admission/documents-section";
import { EditDiscount } from "@/components/admission/fee-edit-controls";
import { RecordPayment } from "@/components/admission/payment-actions";
import { todayInPakistan } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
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
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold tracking-tight">{detail.header.studentName}</h1>
          <Link href={`/admissions/${detail.header.id}/voucher`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Print voucher
          </Link>
        </div>
        <p className="mt-1 text-sm text-neutral-600">{detail.header.programmeName}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <ChangeStatus admissionId={detail.header.id} current={detail.header.status} />
        {detail.header.status === "cancelled" ? null : (
          <AddObjection admissionId={detail.header.id} today={todayInPakistan(new Date())} />
        )}
        <CheckControls
          admissionId={detail.header.id}
          needsCheck={detail.header.needsCheck}
          checked={detail.header.checkedAt !== null}
          owner={user.role === "owner"}
        />
      </div>

      <MoneyTiles detail={detail} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <AdmissionFacts detail={detail} />
          <Suspense fallback={<p className="text-sm text-neutral-600">Loading documents…</p>}>
            <DocumentsSection admissionId={detail.header.id} studentId={detail.header.studentId} />
          </Suspense>
          <Suspense fallback={null}>
            <CredentialsSection admissionId={detail.header.id} studentId={detail.header.studentId} role={user.role} />
          </Suspense>
          <ObjectionsList detail={detail} canEdit={detail.header.status !== "cancelled"} />
        </div>
        <div className="space-y-6">
          <FeesTable
            detail={detail}
            canEdit={user.role === "owner" && detail.header.status !== "cancelled"}
            actions={
              detail.header.status === "cancelled" ? null : (
                <span className="flex flex-wrap gap-2">
                  <AddExtraFee admissionId={detail.header.id} owner={user.role === "owner"} />
                  {user.role === "owner" ? (
                    <EditDiscount
                      admissionId={detail.header.id}
                      type={detail.header.discountType === "fixed" || detail.header.discountType === "percent" ? detail.header.discountType : null}
                      value={detail.header.discountValue}
                    />
                  ) : null}
                </span>
              )
            }
          />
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
          {user.role === "owner" ? (
            <Suspense fallback={null}>
              <AiouFeesSection admissionId={detail.header.id} />
            </Suspense>
          ) : null}
          <RefundsSection detail={detail} owner={user.role === "owner"} today={todayInPakistan(new Date())} />
        </div>
      </div>
    </div>
  );
}
