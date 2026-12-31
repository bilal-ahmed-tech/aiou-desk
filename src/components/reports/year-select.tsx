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

/** Pick any year the report covers. The year goes in the address, so it can be bookmarked. */
export function YearSelect({
  year,
  firstYear,
  currentYear,
}: {
  year: number;
  firstYear: number;
  currentYear: number;
}) {
  const router = useRouter();
  const years = Array.from({ length: currentYear - firstYear + 1 }, (_, i) => currentYear - i);
  const items = years.map((y) => ({ value: String(y), label: String(y) }));

  return (
    <Select
      items={items}
      value={String(year)}
      onValueChange={(value) => {
        if (value !== null) startNav();
        if (value !== null) router.push(`/reports?year=${value}`);
      }}
    >
      <SelectTrigger aria-label="Choose a year" className="w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {years.map((y) => (
          <SelectItem key={y} value={String(y)}>
            {y}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
