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

/**
 * The ledger month picker. Unlike the dashboard's MonthSelect, "All time" is
 * an explicit `?month=all` address so the bare page still opens the current month.
 */
export function LedgerMonthSelect({
  monthKey,
  currentKey,
  count = 24,
}: {
  /** Null means every month together. */
  monthKey: string | null;
  currentKey: string;
  count?: number;
}) {
  const router = useRouter();

  const items: { value: string; label: string }[] = [
    { value: "all", label: "All time" },
    ...Array.from({ length: count }, (_, index) => {
      const value = shiftMonth(currentKey, -index);
      return { value, label: formatMonth(value) };
    }),
  ];
  // A month typed into the address may be older than the list.
  if (monthKey !== null && !items.some((item) => item.value === monthKey)) {
    items.push({ value: monthKey, label: formatMonth(monthKey) });
  }

  return (
    <Select
      items={items}
      value={monthKey ?? "all"}
      onValueChange={(value) => {
        if (value === null) return;
        startNav();
        router.push(value === "all" ? "/ledger?month=all" : `/ledger?month=${value}`);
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
