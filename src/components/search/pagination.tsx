import Link from "next/link";
import { Button } from "@/components/ui/button";

/** "Page 2 of 5 · 93 admissions" with Previous and Next. Draws nothing when there is one page. */
export function Pagination({
  page,
  pages,
  total,
  singular,
  plural,
  hrefFor,
}: {
  page: number;
  pages: number;
  total: number;
  singular: string;
  plural: string;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pages} · {total} {total === 1 ? singular : plural}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button variant="outline" size="sm" render={<Link href={hrefFor(page - 1)} />} nativeButton={false}>
            Previous
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
        )}
        {page < pages ? (
          <Button variant="outline" size="sm" render={<Link href={hrefFor(page + 1)} />} nativeButton={false}>
            Next
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        )}
      </div>
    </nav>
  );
}
