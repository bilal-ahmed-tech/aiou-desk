/** Grey placeholders shown while the real content loads. */

export function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-muted ${className}`} />
  );
}

/** A grey placeholder that can sit inside a sentence or a paragraph (a div cannot, and breaks the page). */
export function InlineBlock({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block animate-pulse rounded-md bg-muted align-middle ${className}`} />;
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
