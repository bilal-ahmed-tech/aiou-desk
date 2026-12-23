import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { pageWindow } from "@/lib/pagination";
import { cn } from "@/lib/utils";

/**
 * "Page 2 of 5 · 93 students" with Previous, page numbers and Next. The numbers need room, so a
 * phone shows only Previous and Next. Draws nothing when there is one page.
 */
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
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
      <span className="text-muted-foreground" aria-live="polite">
        Page {page} of {pages} · {total} {total === 1 ? singular : plural}
      </span>
      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Button variant="outline" size="sm" render={<Link href={hrefFor(page - 1)} />} nativeButton={false}>
            Previous
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
        )}
        <ol className="hidden items-center gap-1 sm:flex">
          {pageWindow(page, pages).map((entry, index) =>
            entry === "gap" ? (
              <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
                …
              </li>
            ) : (
              <li key={entry}>
                <Link
                  href={hrefFor(entry)}
                  aria-label={`Page ${entry}`}
                  aria-current={entry === page ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: entry === page ? "default" : "ghost", size: "sm" }),
                    "min-w-8 tabular-nums",
                  )}
                >
                  {entry}
                </Link>
              </li>
            ),
          )}
        </ol>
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
