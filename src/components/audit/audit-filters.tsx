"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Item = { value: string; label: string };

const ORDER_ITEMS: Item[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

/**
 * The two choices above the change history. It is a plain form that asks for the page again with the choices in
 * the address, so it also works before the page has finished loading. "all" means every table.
 */
export function AuditFilters({ table, order, tables }: { table: string; order: string; tables: Item[] }) {
  const tableItems: Item[] = [{ value: "all", label: "All tables" }, ...tables];
  return (
    <form
      action="/audit"
      method="get"
      className="grid grid-cols-1 items-end gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap"
    >
      <Field label="Table" htmlFor="audit-table">
        <Select name="table" items={tableItems} defaultValue={table === "" ? "all" : table}>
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
        <Select name="order" items={ORDER_ITEMS} defaultValue={order}>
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
      <Button type="submit" variant="outline" className="min-[360px]:col-span-2 sm:col-span-1">
        Show
      </Button>
    </form>
  );
}
