import { FilterChips } from "@/components/search/filter-chips";
import { KIND_OPTIONS } from "@/lib/ledger-kinds";
import { Block, DataTableSkeleton, SearchSkeleton, StatTileSkeleton } from "@/components/skeletons";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";

/** The table part of each list page, with its real column titles. Used by the loading page and by the page itself. */
export function StudentsTableSkeleton() {
  return (
    <DataTableSkeleton
      until="xl"
      rowHeight={53}
      phoneRowHeight={81}
      label="Loading students"
      columns={[
          { label: "Student", bar: "w-40", avatar: true },
          { label: "CNIC", bar: "w-28" },
          { label: "Phone", bar: "w-24" },
          { label: "Programme", bar: "w-28" },
          { label: "Balance", bar: "w-16", className: "text-right" },
        ]}
    />
  );
}

export function PaymentsTableSkeleton() {
  return (
    <DataTableSkeleton
      
      rowHeight={37}
      label="Loading payments"
      columns={[
          { label: "Receipt", bar: "w-24" },
          { label: "Date", bar: "w-20" },
          { label: "Student", bar: "w-28" },
          { label: "Programme", bar: "w-24", className: "hidden xl:table-cell" },
          { label: "Method", bar: "w-16" },
          { label: "Amount", bar: "w-16", className: "text-right" },
          { label: "Balance after", bar: "w-16", className: "text-right" },
          { label: "Proof", bar: "w-14" },
        ]}
    />
  );
}

export function AdmissionsTableSkeleton() {
  return (
    <DataTableSkeleton
      until="xl"
      rowHeight={58}
      phoneRowHeight={91}
      label="Loading admissions"
      columns={[
          { label: "Student", bar: "w-36", twoLine: true },
          { label: "Programme", bar: "w-28" },
          { label: "Status", bar: "w-20" },
          { label: "Paid", bar: "w-16" },
          { label: "Left to pay", bar: "w-16" },
        ]}
    />
  );
}

export function LedgerTableSkeleton() {
  return (
    <DataTableSkeleton
      
      rowHeight={45}
        rows={8}
      label="Loading entries"
      columns={[
          { label: "Date", bar: "w-20" },
          { label: "Category", bar: "w-24" },
          { label: "Note", bar: "w-48" },
          { label: "Amount", bar: "w-16", className: "text-right" },
          { label: " ", bar: "w-10" },
        ]}
    />
  );
}

export function AuditTableSkeleton() {
  return (
    <DataTableSkeleton
      
      rowHeight={75}
      label="Loading change history"
      columns={[
          { label: "When", bar: "w-28" },
          { label: "Who", bar: "w-24" },
          { label: "Table", bar: "w-24" },
          { label: "Changes", bar: "w-56" },
        ]}
    />
  );
}


/** Everything under the ledger title: tiles, search, kind switch and the table. */
export function LedgerBodySkeleton() {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        <StatTileSkeleton label="Other income" />
        <StatTileSkeleton label="Expenses" />
        <StatTileSkeleton label="Difference" className="max-[379px]:hidden lg:flex" />
      </div>
      <div className="space-y-3">
        <SearchSkeleton placeholder="Category or note" />
        <FilterChips label="Income or expenses" param="kind" options={KIND_OPTIONS} current="all" basePath="/ledger" keep={{}} />
      </div>
      <LedgerTableSkeleton />
    </>
  );
}

/** The three report blocks: month by month, money collected, commission by admission. */
export function ReportsBodySkeleton() {
  return (
    <div className="space-y-6">
      <section aria-hidden="true" className="space-y-3">
        <SectionHeading>Month by month</SectionHeading>
        <DataTableSkeleton
          rows={4}
          rowHeight={44}
          label="Loading the month by month figures"
          columns={[
            { label: "Month", bar: "w-28" },
            { label: "Commission", bar: "w-16", className: "text-right" },
            { label: "Collected", bar: "w-16", className: "text-right" },
            { label: "Other income", bar: "w-16", className: "text-right" },
            { label: "Expenses", bar: "w-16", className: "text-right" },
            { label: "Net", bar: "w-16", className: "text-right" },
          ]}
        />
      </section>
      <section aria-hidden="true" className="space-y-3">
        <SectionHeading>Money collected</SectionHeading>
        <div className="grid gap-3 lg:grid-cols-2">
          <Block className="h-28 rounded-lg" />
          <Block className="h-28 rounded-lg" />
        </div>
      </section>
      <section aria-hidden="true" className="space-y-3">
        <SectionHeading>Commission by admission</SectionHeading>
        <Card as="ul" divided>
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <Block className="h-5 w-36" />
                <Block className="h-5 w-20" />
              </div>
              <Block className="mt-1.5 h-4 w-80 max-w-full" />
            </li>
          ))}
        </Card>
      </section>
    </div>
  );
}
