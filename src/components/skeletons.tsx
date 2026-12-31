/** Grey placeholders shown while the real content loads. A light band sweeps across them (the `skeleton` class). */
import { Search } from "lucide-react";

export function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`skeleton ${className.includes("rounded") ? "" : "rounded-md"} bg-muted ${className}`} />
  );
}

/** A grey placeholder that can sit inside a sentence or a paragraph (a div cannot, and breaks the page). */
export function InlineBlock({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block skeleton ${className.includes("rounded") ? "" : "rounded-md"} bg-muted align-middle ${className}`} />;
}

export function NavSkeleton() {
  return (
    <div className="flex flex-col gap-1" role="status" aria-label="Loading menu">
      {Array.from({ length: 6 }, (_, index) => (
        <Block key={index} className="h-9 w-full" />
      ))}
    </div>
  );
}

export function UserMenuSkeleton() {
  return <Block className="h-7 w-[72px] md:h-20 md:w-full" />;
}

/** Placeholder for the account card pinned to the bottom of the sidebar. */
export function SidebarUserSkeleton() {
  return <Block className="h-[76px] w-full" />;
}

/**
 * A page-shaped placeholder: a title row, a strip of figures, then two wide
 * panels — close to what the dashboard and the list pages render.
 */
export function MainSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Block className="h-6 w-44" />
          <Block className="h-4 w-72 max-w-full" />
        </div>
        <Block className="h-9 w-32" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Block className="h-20" />
        <Block className="h-20" />
        <Block className="h-20" />
        <Block className="h-20" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Block className="h-64" />
        <Block className="h-64" />
      </div>
    </div>
  );
}

/** A card holding a few grey rows, shaped like the tables on list pages. */
export function TableCardSkeleton({ rows = 8, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4" role="status" aria-label={label}>
      <div aria-hidden="true" className="space-y-3">
        <Block className="h-4 w-full max-w-md" />
        {Array.from({ length: rows }, (_, i) => (
          <Block key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

/**
 * The whole app frame while the shell resolves: a top bar, a sidebar column
 * and a page-shaped main area — so the layout never jumps when it lands.
 */
export function AppShellSkeleton() {
  return (
    <div className="min-h-dvh bg-background" role="status" aria-label="Loading">
      <div aria-hidden="true" className="h-14 border-b border-border md:hidden" />
      <div className="md:flex md:items-start">
        <div className="hidden w-60 shrink-0 flex-col gap-4 border-r border-border p-4 md:flex">
          <Block className="h-8 w-32" />
          <NavSkeleton />
          <div className="mt-auto space-y-3">
            <Block className="h-16 w-full" />
            <Block className="h-9 w-full" />
          </div>
        </div>
        <div className="min-w-0 flex-1 p-4 md:p-8">
          <MainSkeleton />
        </div>
      </div>
    </div>
  );
}

/**
 * The storage and backup strip at the top of the owner's dashboard, with the same cells, padding and text
 * lines as the real one, so it swaps in without moving anything.
 */
export function StatusStripSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading system status"
      className={`grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 ${className}`}
    >
      <div className="bg-card p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-medium text-muted-foreground">Storage</p>
          <InlineBlock className="h-3 w-16" />
        </div>
        <Block className="mt-2 h-5 w-40" />
        <Block className="mt-2.5 h-2 w-full rounded-full" />
        <Block className="mt-2 h-4 w-56 max-w-full" />
      </div>
      <div className="bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">Backup</p>
        <Block className="mt-1.5 h-5 w-48" />
        <Block className="mt-1 h-4 w-full max-w-sm" />
        <Block className="mt-1 h-4 w-2/3" />
      </div>
    </div>
  );
}

/** The page title written out for real (it never changes), with a grey line where the count or hint goes. */
export function TitleSkeleton({ title, hintWidth = "w-48" }: { title: string; hintWidth?: string }) {
  return (
    <div className="min-w-0 flex-1 basis-60">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-1 flex h-5 items-center">
        <Block className={`h-4 ${hintWidth}`} />
      </div>
    </div>
  );
}

/** Looks like the live search box (same size, icon and words) but does nothing. */
export function SearchSkeleton({ placeholder }: { placeholder: string }) {
  return (
    <div aria-hidden="true" className="relative max-w-lg sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <div className="flex h-10 w-full items-center rounded-lg border border-input bg-background pr-10 pl-9 text-sm text-muted-foreground">
        {placeholder}
      </div>
    </div>
  );
}

export interface SkeletonColumn {
  /** The real column title. */
  label: string;
  /** Width of the grey bar standing in for the data, such as "w-24". */
  bar: string;
  className?: string;
  /** Put a round avatar and a second grey line before the bar, as the students list does. */
  avatar?: boolean;
  /** Two grey lines (a name and the line under it) without an avatar, as the admissions list does. */
  twoLine?: boolean;
}

/**
 * A table card with the real column titles and rows of the real height, grey only where the data goes.
 * `rowHeight` is the pixel height of a loaded row, so the card is the same size as the real one.
 */
export function DataTableSkeleton({
  columns,
  rows = 10,
  rowHeight = 45,
  label = "Loading",
  until = "lg",
  phoneRowHeight = 65,
}: {
  columns: readonly SkeletonColumn[];
  rows?: number;
  rowHeight?: number;
  label?: string;
  /** Below this width the real page shows stacked rows instead of a table (see PhoneList). */
  until?: "lg" | "xl" | "2xl";
  /** Pixel height of a stacked row on a phone. */
  phoneRowHeight?: number;
}) {
  const tableOnly = { lg: "hidden lg:block", xl: "hidden xl:block", "2xl": "hidden 2xl:block" }[until];
  const phoneOnly = { lg: "lg:hidden", xl: "xl:hidden", "2xl": "2xl:hidden" }[until];
  const head = "h-10 px-2 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase";
  return (
    <div role="status" aria-label={label} className="rounded-lg border border-border bg-card">
      <ul aria-hidden="true" className={`divide-y divide-border ${phoneOnly}`}>
        {Array.from({ length: rows }, (_, row) => (
          <li key={row} className="flex flex-col justify-center px-4" style={{ height: phoneRowHeight }}>
            <div className="flex items-center justify-between gap-3">
              <Block className="h-5 w-40" />
              <Block className="h-5 w-16" />
            </div>
            <Block className="mt-1 h-4 w-56 max-w-full" />
          </li>
        ))}
      </ul>
      <div className={`overflow-hidden ${tableOnly}`}>
        <table aria-hidden="true" className="w-full text-sm">
          <thead>
            <tr className="border-b">
              {columns.map((column, i) => (
                <th
                  key={column.label}
                  className={`${head} ${i === 0 ? "pl-4" : ""} ${i === columns.length - 1 ? "pr-4" : ""} ${column.className ?? ""}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, row) => (
              <tr key={row} className="border-b last:border-0" style={{ height: rowHeight }}>
                {columns.map((column, i) => (
                  <td key={column.label} className={`px-2 ${i === 0 ? "pl-4" : ""} ${i === columns.length - 1 ? "pr-4" : ""} ${column.className ?? ""}`}>
                    {column.avatar ? (
                      <div className="flex items-center gap-3">
                        <Block className="size-8 shrink-0 rounded-full" />
                        <div className="space-y-1.5">
                          <Block className={`h-4 ${column.bar}`} />
                          <Block className="h-3 w-28" />
                        </div>
                      </div>
                    ) : column.twoLine ? (
                      <div className="space-y-1.5">
                        <Block className={`h-4 ${column.bar}`} />
                        <Block className="h-3 w-28" />
                      </div>
                    ) : (
                      <Block className={`h-4 ${column.bar} ${column.className?.includes("text-right") ? "ml-auto" : ""}`} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A figure tile with its real label and a grey number, the same size as the loaded tile. */
export function StatTileSkeleton({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-4 shadow-card ${className}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-1 flex h-9 items-center">
        <Block className="h-6 w-32 max-w-full" />
      </div>
    </div>
  );
}

/** The chip row shown as a segmented switch, with the first choice selected, like the real FilterChips. */
export function ChipsSkeleton({ options }: { options: readonly string[] }) {
  return (
    <div aria-hidden="true" className="flex w-fit max-w-full items-center gap-0.5 rounded-md bg-muted p-0.5 text-sm">
      {options.map((option, i) => (
        <span
          key={option}
          className={`rounded-sm px-3 py-1 font-medium whitespace-nowrap ${i === 0 ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
        >
          {option}
        </span>
      ))}
    </div>
  );
}
