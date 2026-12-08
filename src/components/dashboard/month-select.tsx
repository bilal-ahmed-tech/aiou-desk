"use client";

import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMonth, shiftMonth } from "@/lib/months";

/** Jump to any of the last two years. The month goes in the address, so it can be bookmarked. */
export function MonthSelect({
  monthKey,
  currentKey,
  count = 24,
}: {
  monthKey: string;
  currentKey: string;
  count?: number;
}) {
  const router = useRouter();

  const items = Array.from({ length: count }, (_, index) => {
    const value = shiftMonth(currentKey, -index);
    return { value, label: formatMonth(value) };
  });
  // A month typed into the address may be older than the list.
  if (!items.some((item) => item.value === monthKey)) {
    items.push({ value: monthKey, label: formatMonth(monthKey) });
  }

  return (
    <Select
      items={items}
      value={monthKey}
      onValueChange={(value) => {
        if (value === null) return;
        router.push(value === currentKey ? "/" : `/?month=${value}`);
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
