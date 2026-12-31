import Link from "next/link";
import { SlideIndicator } from "@/components/slide-indicator";
import { PAYMENT_FILTERS, type PaymentFilter } from "@/lib/payments";
import { cn } from "@/lib/utils";

const LABELS: Record<PaymentFilter, string> = {
  posted: "Active",
  voided: "Cancelled",
  all: "All",
};

function href(filter: PaymentFilter, q: string): string {
  const params = new URLSearchParams();
  if (filter !== "posted") params.set("status", filter);
  if (q !== "") params.set("q", q);
  const text = params.toString();
  return text === "" ? "/payments" : `/payments?${text}`;
}

/** Active / Cancelled / All as a segmented control, keeping the current search text. */
export function PaymentFilterNav({ current, q }: { current: PaymentFilter; q: string }) {
  return (
    <nav
      aria-label="Payment status"
      className="chips flex items-center gap-0.5 rounded-md bg-muted p-0.5 text-sm"
    >
      <SlideIndicator />
      {PAYMENT_FILTERS.map((filter) => (
        <Link
          key={filter}
          href={href(filter, q)}
          aria-current={filter === current ? "page" : undefined}
          className={cn(
            "rounded-sm px-3 py-1 font-medium transition-colors",
            filter === current ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LABELS[filter]}
        </Link>
      ))}
    </nav>
  );
}
