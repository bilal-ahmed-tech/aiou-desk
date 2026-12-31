import { RouteSkeleton } from "@/components/route-skeleton";
import AdmissionDetail from "@/app/(app)/admissions/[id]/loading";
import NextYear from "@/app/(app)/admissions/[id]/next-year/loading";
import Receipt from "@/app/(app)/admissions/[id]/receipt/[paymentId]/loading";
import Statement from "@/app/(app)/admissions/[id]/statement/loading";
import Voucher from "@/app/(app)/admissions/[id]/voucher/loading";
import Admissions from "@/app/(app)/admissions/loading";
import Audit from "@/app/(app)/audit/loading";
import Backup from "@/app/(app)/backup/loading";
import Dashboard from "@/app/(app)/dashboard/loading";
import Drafts from "@/app/(app)/enrolments/drafts/loading";
import NewEnrolment from "@/app/(app)/enrolments/new/loading";
import Ledger from "@/app/(app)/ledger/loading";
import Payments from "@/app/(app)/payments/loading";
import Problems from "@/app/(app)/problems/loading";
import Reports from "@/app/(app)/reports/loading";
import Settings from "@/app/(app)/settings/loading";
import StudentDetail from "@/app/(app)/students/[id]/loading";
import Students from "@/app/(app)/students/loading";
import Team from "@/app/(app)/team/loading";

/**
 * Every page placeholder, built here on the server (the loading files use server only helpers) and handed to
 * the small client component that shows the one matching the address. More specific paths come first.
 */
export function PageAreaSkeleton() {
  return (
    <RouteSkeleton
      routes={[
        { pattern: String.raw`^\/admissions\/[^/]+\/next-year\/?$`, node: <NextYear /> },
        { pattern: String.raw`^\/admissions\/[^/]+\/receipt\/[^/]+\/?$`, node: <Receipt /> },
        { pattern: String.raw`^\/admissions\/[^/]+\/statement\/?$`, node: <Statement /> },
        { pattern: String.raw`^\/admissions\/[^/]+\/voucher\/?$`, node: <Voucher /> },
        { pattern: String.raw`^\/admissions\/[^/]+\/?$`, node: <AdmissionDetail /> },
        { pattern: String.raw`^\/admissions\/?$`, node: <Admissions /> },
        { pattern: String.raw`^\/audit\/?$`, node: <Audit /> },
        { pattern: String.raw`^\/backup\/?$`, node: <Backup /> },
        { pattern: String.raw`^\/dashboard\/?$`, node: <Dashboard /> },
        { pattern: String.raw`^\/enrolments\/drafts\/?$`, node: <Drafts /> },
        { pattern: String.raw`^\/enrolments\/new\/?$`, node: <NewEnrolment /> },
        { pattern: String.raw`^\/ledger\/?$`, node: <Ledger /> },
        { pattern: String.raw`^\/payments\/?$`, node: <Payments /> },
        { pattern: String.raw`^\/problems\/?$`, node: <Problems /> },
        { pattern: String.raw`^\/reports\/?$`, node: <Reports /> },
        { pattern: String.raw`^\/settings\/?$`, node: <Settings /> },
        { pattern: String.raw`^\/students\/[^/]+\/?$`, node: <StudentDetail /> },
        { pattern: String.raw`^\/students\/?$`, node: <Students /> },
        { pattern: String.raw`^\/team\/?$`, node: <Team /> }
      ]}
    />
  );
}
