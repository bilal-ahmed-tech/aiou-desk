"use client";

import { useRouter } from "next/navigation";
import { startNav } from "@/lib/nav-pending";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMonth, shiftMonth } from "@/lib/months";

/** Filter to one month, or show all months. The month goes in the address, so it can be bookmarked. */
const ALL_MONTHS = "all";

export function MonthSelect({
  monthKey,
  currentKey,
  count = 24,
  basePath = "/dashboard",
  allMonths = true,
}: {
  /** Null shows every month together. */
  monthKey: string | null;
  currentKey: string;
  count?: number;
  /** The page the month goes on, for example "/ledger". */
  basePath?: string;
  /** Offer "All months" as a choice. */
  allMonths?: boolean;
}) {
  const router = useRouter();

  const items: { value: string; label: string }[] = allMonths
    ? [{ value: ALL_MONTHS, label: "All months" }]
    : [];
  items.push(...Array.from({ length: count }, (_, index) => {
    const value = shiftMonth(currentKey, -index);
    return { value, label: formatMonth(value) };
  }));
  // A month typed into the address may be older than the list.
  if (monthKey !== null && !items.some((item) => item.value === monthKey)) {
    items.push({ value: monthKey, label: formatMonth(monthKey) });
  }

  return (
    <Select
      items={items}
      value={monthKey ?? ALL_MONTHS}
      onValueChange={(value) => {
        if (value === null) return;
        startNav();
        router.push(value === ALL_MONTHS ? basePath : `${basePath}?month=${value}`);
      }}
    >
      <SelectTrigger aria-label="Choose a month" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
