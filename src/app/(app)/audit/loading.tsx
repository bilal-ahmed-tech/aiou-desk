import { AuditFilters } from "@/components/audit/audit-filters";
import { AUDIT_TABLES, auditTableLabel } from "@/lib/audit";
import { AuditTableSkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";
import { PageHeader } from "@/components/page-header";

/** Change history while it loads: real title, filter labels and column titles. */
export default function AuditLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading change history">
      <PageHeader
        title="Change history"
        description={<><Block className="mr-1 inline-block h-4 w-52 align-middle" /> Only the owner can see this page.</>}
        wide
      />
      <AuditFilters table="" order="newest" tables={AUDIT_TABLES.map((name) => ({ value: name, label: auditTableLabel(name) }))} />
      <AuditTableSkeleton />
    </div>
  );
}
