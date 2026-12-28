import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Printer } from "lucide-react";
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
import { ReopenAdmission } from "@/components/admission/reopen-admission";
import { FollowUpsSection } from "@/components/admission/follow-ups-section";
import { DocumentsSection } from "@/components/admission/documents-section";
import { CorrectProgramme, EditDetails } from "@/components/admission/edit-admission";
import { EditDiscount } from "@/components/admission/fee-edit-controls";
import { RecordPayment } from "@/components/admission/payment-actions";
import { StatusBadge } from "@/components/status-badge";
import { DELIVERY_MODES, labelOf } from "@/data/labels";
import { formatRupees, todayInPakistan } from "@/lib/format";
import { formatSession, listSessions } from "@/lib/sessions";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { loadAdmissionDetail } from "@/lib/admission-detail";
import { resolveWhatsapp } from "@/lib/identity";
import { createClient } from "@/lib/supabase/server";
import { receivedMessage, reminderMessage } from "@/lib/whatsapp-messages";

export const metadata: Metadata = { title: "Admission" };

/**
 * Holds the place of a section that is still loading, at the height it usually ends up. The buttons
 * below it then stay where they are when the section arrives, instead of being pushed down.
 */
function SectionPlaceholder({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl border border-border bg-muted/60 ${className}`} />;
}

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
  const h = detail.header;
  const supabase = await createClient();
  const { data: contact } = await supabase
    .from("students")
    .select("phone, whatsapp_mode, whatsapp_number")
    .eq("id", h.studentId)
    .maybeSingle();
  const whatsappNumber = contact
    ? resolveWhatsapp(contact.whatsapp_mode, contact.phone, contact.whatsapp_number)
    : null;
  const latestPayment = detail.payments.find((p) => p.status === "posted") ?? null;
  const recordPayment = (
    <RecordPayment
      admissionId={h.id}
      today={todayInPakistan(new Date())}
      balance={detail.money.balance}
    />
  );

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to the dashboard
        </Link>

        {/* Command card: who this is, where they stand, and the daily actions. */}
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.05)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 px-4 py-4 sm:px-5 sm:py-5">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">{h.studentName}</h1>
                <StatusBadge status={h.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                {h.programmeName}
                {" · "}
                {formatSession(h.startSession)}
                {" · "}
                {h.semesterCount} {h.semesterCount === 1 ? "semester" : "semesters"}
                {" · "}
                {labelOf(DELIVERY_MODES, h.deliveryMode)}
                {h.campusCode ? `, ${h.campusCode}` : ""}
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Balance due </span>
                <span
                  className={`font-mono text-lg font-semibold tabular-nums ${
                    detail.money.balance > 0
                      ? "text-danger-700 dark:text-danger-300"
                      : "text-success-700 dark:text-success-300"
                  }`}
                >
                  {formatRupees(detail.money.balance)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {h.status === "cancelled" ? null : recordPayment}
              <Link
                href={`/admissions/${h.id}/voucher`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Printer aria-hidden="true" />
                Voucher
              </Link>
              <Link
                href={`/admissions/${h.id}/statement`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <FileText aria-hidden="true" />
                Statement
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/40 px-4 py-2.5 sm:px-5 dark:bg-muted/20">
            <ChangeStatus admissionId={h.id} current={h.status} />
            <Link
              href={`/enrolments/new?student=${h.studentId}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              New programme
            </Link>
            {h.status === "cancelled" ? null : (
              <AddObjection admissionId={h.id} today={todayInPakistan(new Date())} />
            )}
            <EditDetails
              admissionId={h.id}
              aiouStudentId={h.aiouStudentId}
              submittedOn={h.submittedOn}
              today={todayInPakistan(new Date())}
            />
            {user.role === "owner" && h.status === "cancelled" ? <ReopenAdmission admissionId={h.id} /> : null}
            {user.role === "owner" && h.status !== "cancelled" ? (
              <CorrectProgramme
                admissionId={h.id}
                programmeCode={h.programmeCode}
                programmeName={h.programmeName}
                campusCode={h.campusCode}
                startSession={h.startSession}
                sessions={listSessions({ back: 3, ahead: 4 }).map((x) => ({ code: x.code, label: x.label }))}
              />
            ) : null}
            <CheckControls
              admissionId={h.id}
              needsCheck={h.needsCheck}
              checked={h.checkedAt !== null}
              owner={user.role === "owner"}
            />
          </div>
        </div>
      </header>

      <MoneyTiles detail={detail} owner={user.role === "owner"} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
          <AdmissionFacts detail={detail} />
          <Suspense fallback={<SectionPlaceholder className="h-[277px]" />}>
            <DocumentsSection admissionId={h.id} studentId={h.studentId} />
          </Suspense>
          <Suspense fallback={<SectionPlaceholder className="h-40" />}>
            <CredentialsSection admissionId={h.id} studentId={h.studentId} role={user.role} />
          </Suspense>
          <ObjectionsList detail={detail} canEdit={h.status !== "cancelled"} />
          <Suspense fallback={<SectionPlaceholder className="h-[238px] max-sm:h-[278px]" />}>
            <FollowUpsSection
              admissionId={h.id}
              today={todayInPakistan(new Date())}
              whatsapp={whatsappNumber}
              reminder={
                detail.money.balance > 0 && h.status !== "cancelled"
                  ? reminderMessage({
                      studentName: h.studentName,
                      programmeName: h.programmeName,
                      amountDue: detail.money.balance,
                    })
                  : null
              }
              received={
                latestPayment
                  ? receivedMessage({
                      studentName: h.studentName,
                      programmeName: h.programmeName,
                      amount: latestPayment.amount,
                      receiptNo: latestPayment.receiptNo,
                      balance: detail.money.balance,
                    })
                  : null
              }
            />
          </Suspense>
        </div>
        <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300 motion-safe:delay-75">
          <FeesTable
            detail={detail}
            canEdit={user.role === "owner" && h.status !== "cancelled"}
            canSetDueDate={h.status !== "cancelled"}
            actions={
              h.status === "cancelled" ? null : (
                <span className="flex flex-wrap items-center gap-2">
                  <AddExtraFee admissionId={h.id} owner={user.role === "owner"} />
                  {user.role === "owner" ? (
                    <EditDiscount
                      admissionId={h.id}
                      type={h.discountType === "fixed" || h.discountType === "percent" ? h.discountType : null}
                      value={h.discountValue}
                    />
                  ) : null}
                </span>
              )
            }
          />
          <PaymentsTable
            detail={detail}
            canVoid={user.role === "owner"}
            canMove={user.role === "owner"}
            actions={
              <RecordPayment
                admissionId={h.id}
                today={todayInPakistan(new Date())}
                balance={detail.money.balance}
              />
            }
          />
          {user.role === "owner" ? (
            <Suspense fallback={<SectionPlaceholder className="h-[245px] max-sm:h-[373px]" />}>
              <AiouFeesSection admissionId={h.id} />
            </Suspense>
          ) : null}
          <RefundsSection detail={detail} owner={user.role === "owner"} today={todayInPakistan(new Date())} />
        </div>
      </div>
    </div>
  );
}
