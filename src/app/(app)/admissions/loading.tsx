import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { AdmissionsTableSkeleton } from "@/components/list-skeletons";
import { FilterChips } from "@/components/search/filter-chips";
import { InlineBlock, SearchSkeleton } from "@/components/skeletons";
import { ADMISSION_STATUS_FILTERS, CHECK_FILTERS, LIST_FILTERS, MONEY_FILTERS } from "@/lib/admissions-list";

/** The admissions list while it loads: real title, search, filters and column titles (the filters show their usual choice). */
export default function AdmissionsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading admissions">
      <PageHeader
        title="Admissions"
        description={<InlineBlock className="h-4 w-44" />}
        actions={<span className={buttonVariants()}>New enrolment</span>}
        live
      />
      <div className="space-y-3">
        <SearchSkeleton placeholder="Name, CNIC, phone or programme" />
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <FilterChips label="Status" showLabel param="status" options={ADMISSION_STATUS_FILTERS} current="open" basePath="/admissions" keep={{}} />
          <FilterChips label="Money" showLabel param="money" options={MONEY_FILTERS} current="any" basePath="/admissions" keep={{}} />
          <FilterChips label="Checks" showLabel param="check" options={CHECK_FILTERS} current="any" basePath="/admissions" keep={{}} />
          <FilterChips label="Dashboard list" showLabel param="list" options={LIST_FILTERS} current="any" basePath="/admissions" keep={{}} />
        </div>
      </div>
      <AdmissionsTableSkeleton />
    </div>
  );
}
