/** Grey placeholders shown while the real content loads. */

function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-neutral-200 ${className}`} />
  );
}

export function NavSkeleton() {
  return (
    <div className="flex gap-2 md:flex-col" role="status" aria-label="Loading menu">
      <Block className="h-9 w-28 md:w-full" />
      <Block className="h-9 w-28 md:w-full" />
    </div>
  );
}

export function UserMenuSkeleton() {
  return <Block className="h-9 w-28 md:h-20 md:w-full" />;
}

export function MainSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <Block className="h-8 w-56" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Block className="h-24" />
        <Block className="h-24" />
        <Block className="h-24" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Block className="h-48" />
        <Block className="h-48" />
      </div>
    </div>
  );
}
