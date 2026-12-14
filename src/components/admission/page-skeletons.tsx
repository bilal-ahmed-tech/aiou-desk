/** Loading placeholders for the admission pages. Same pulse style as src/components/skeletons.tsx. */

function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-neutral-200 ${className}`} />
  );
}

function Section({ className = "h-40" }: { className?: string }) {
  return <Block className={`w-full rounded-lg ${className}`} />;
}

/** Matches the admission detail page: header card, money tiles, two columns of sections. */
export function AdmissionDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading admission">
      <Block className="h-4 w-36" />
      <div className="space-y-4 rounded-lg border border-neutral-200 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Block className="h-6 w-48" />
            <Block className="h-4 w-72 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Block className="h-9 w-32" />
            <Block className="h-7 w-24" />
            <Block className="h-7 w-24" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
        <Block className="h-24" />
        <Block className="h-24" />
        <Block className="h-24" />
        <Block className="h-24" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section className="h-56" />
          <Section />
          <Section className="h-24" />
        </div>
        <div className="space-y-6">
          <Section className="h-64" />
          <Section className="h-48" />
          <Section className="h-32" />
        </div>
      </div>
    </div>
  );
}

/** Matches the voucher, statement and receipt pages: options column beside a paper sheet. */
export function PrintPageSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]" role="status" aria-label="Loading page">
      <div className="space-y-4">
        <Block className="h-4 w-36" />
        <Block className="h-6 w-40" />
        <Block className="h-4 w-56" />
        <div className="space-y-2.5">
          <Block className="h-4 w-full" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-4/5" />
          <Block className="h-4 w-full" />
        </div>
        <Block className="h-10 w-full" />
        <div className="grid grid-cols-2 gap-2">
          <Block className="h-9" />
          <Block className="h-9" />
        </div>
      </div>
      <Block className="h-[32rem] w-full rounded-lg" />
    </div>
  );
}

/** Matches the next-year form: a heading line and rows of fee inputs. */
export function NextYearSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <Block className="h-4 w-36" />
      <Block className="h-6 w-48" />
      <Block className="h-4 w-80 max-w-full" />
      <div className="max-w-xl space-y-4">
        <div className="space-y-2">
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <Block className="h-4" />
            <Block className="h-4" />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid grid-cols-[6rem_1fr] items-center gap-3">
              <Block className="h-4 w-20" />
              <Block className="h-10 w-full" />
            </div>
          ))}
        </div>
        <Block className="h-px w-full" />
        <Block className="h-10 w-40" />
      </div>
    </div>
  );
}
