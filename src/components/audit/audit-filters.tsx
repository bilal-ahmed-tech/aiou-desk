"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Item = { value: string; label: string };

const ORDER_ITEMS: Item[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

/**
 * The two choices above the change history. Picking one opens the page again with the choices in the address, so
 * there is no button to press. "all" means every table.
 */
export function AuditFilters({ table, order, tables }: { table: string; order: string; tables: Item[] }) {
  const router = useRouter();
  const [chosen, setChosen] = useState({ table: table === "" ? "all" : table, order });
  const tableItems: Item[] = [{ value: "all", label: "All tables" }, ...tables];

  function choose(next: { table: string; order: string }) {
    setChosen(next);
    const params = new URLSearchParams();
    if (next.table !== "all") params.set("table", next.table);
    params.set("order", next.order);
    router.push(`/audit?${params.toString()}`);
  }

  return (
    <div
      className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap"
    >
      <Field label="Table" htmlFor="audit-table">
        <Select items={tableItems} value={chosen.table} onValueChange={(v) => v !== null && choose({ ...chosen, table: v })}>
          <SelectTrigger id="audit-table" className="w-full sm:w-auto sm:min-w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tableItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Order" htmlFor="audit-order">
        <Select items={ORDER_ITEMS} value={chosen.order} onValueChange={(v) => v !== null && choose({ ...chosen, order: v })}>
          <SelectTrigger id="audit-order" className="w-full sm:w-auto sm:min-w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ORDER_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
