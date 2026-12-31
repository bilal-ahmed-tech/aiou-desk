import { PendingFade } from "@/components/nav-progress";
import type { Metadata } from "next";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { History } from "lucide-react";
import { AuditChanges } from "@/components/audit/audit-changes";
import { Pagination } from "@/components/search/pagination";
import { EmptyState } from "@/components/empty-state";
import { InlineBlock } from "@/components/skeletons";
import { AuditTableSkeleton } from "@/components/list-skeletons";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import {
  AUDIT_PER_PAGE,
  AUDIT_TABLES,
  auditTableLabel,
  cleanAuditOrder,
  cleanAuditTable,
  loadAuditLog,
  type AuditOrder,
  type AuditTable,
} from "@/lib/audit";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Change history" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const SELECT_CLASS =
  "h-9 w-full min-w-0 max-w-64 cursor-pointer sm:w-auto sm:min-w-40 rounded-md border border-input bg-card px-3 text-sm transition-[color,background-color,border-color,box-shadow] duration-150 ease-out-quint outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function pageLink(table: AuditTable | "", order: AuditOrder, page: number): string {
  const params = new URLSearchParams();
  if (table !== "") params.set("table", table);
  if (order !== "newest") params.set("order", order);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text === "" ? "/audit" : `/audit?${text}`;
}

/** The count and the table ask the same question; this makes it one database call per request. */
const loadAudit = cache((table: ReturnType<typeof cleanAuditTable>, order: ReturnType<typeof cleanAuditOrder>, page: number) =>
  loadAuditLog({ table, order, page }),
);

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string | string[]; order?: string | string[]; page?: string | string[] }>;
}) {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/dashboard");

  const params = await searchParams;
  const table = cleanAuditTable(typeof params.table === "string" ? params.table : "");
  const order = cleanAuditOrder(typeof params.order === "string" ? params.order : "");
  const asked = Number(typeof params.page === "string" ? params.page : "1");
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 10_000 ? asked : 1;

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Change history</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          <Suspense fallback={<InlineBlock className="mr-1 h-4 w-52" />}>
            <AuditCount table={table} order={order} page={page} />
          </Suspense>{" "}
          Only the owner can see this page.
        </p>
      </header>

      <form action="/audit" method="get" className="grid grid-cols-1 items-end gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap">
        <div className="space-y-1.5">
          <label htmlFor="audit-table" className="block text-sm font-medium">
            Table
          </label>
          <select id="audit-table" name="table" defaultValue={table} className={SELECT_CLASS}>
            <option value="">All tables</option>
            {AUDIT_TABLES.map((name) => (
              <option key={name} value={name}>
                {auditTableLabel(name)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="audit-order" className="block text-sm font-medium">
            Order
          </label>
          <select id="audit-order" name="order" defaultValue={order} className={SELECT_CLASS}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        <Button type="submit" variant="outline" className="min-[360px]:col-span-2 sm:col-span-1">
          Show
        </Button>
      </form>

      <PendingFade>
        <Suspense fallback={<AuditTableSkeleton />}>
          <AuditList table={table} order={order} page={page} />
        </Suspense>
      </PendingFade>
    </div>
  );
}

type Ask = { table: ReturnType<typeof cleanAuditTable>; order: ReturnType<typeof cleanAuditOrder>; page: number };

async function AuditCount({ table, order, page }: Ask) {
  const result = await loadAudit(table, order, page);
  if (!result.ok) return null;
  return `${result.total} ${result.total === 1 ? "change" : "changes"} recorded, ${order === "oldest" ? "oldest" : "newest"} first.`;
}

async function AuditList({ table, order, page }: Ask) {
  const result = await loadAudit(table, order, page);
  const pages = result.ok ? Math.max(1, Math.ceil(result.total / AUDIT_PER_PAGE)) : 1;

  return (
    <>
      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : result.rows.length === 0 ? (
        <EmptyState
          icon={History}
          title={table === "" && order === "newest" ? "No changes recorded yet" : "Nothing matches those filters"}
        >
          {table === "" && order === "newest"
            ? "Changes will appear here once someone adds, edits or removes a record."
            : "Try a different table or order."}
        </EmptyState>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card">
            <PhoneList label="Changes" until="lg">
              {result.rows.map((row) => (
                <PhoneRow
                  key={row.id}
                  title={auditTableLabel(row.tableName)}
                  meta={`${formatDateTime(row.occurredAt)} · ${row.actorName || "—"}`}
                >
                  <div className="mt-1.5 text-sm">
                    <AuditChanges entry={row} />
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-neutral-500">{row.recordId}</span>
                  </div>
                </PhoneRow>
              ))}
            </PhoneList>
            <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>When</TableHead>
                  <TableHead className={HEAD}>Who</TableHead>
                  <TableHead className={HEAD}>Table</TableHead>
                  <TableHead className={HEAD}>Changes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((row) => (
                  <TableRow key={row.id} className="align-top hover:bg-muted/30 transition-colors">
                    <TableCell className="pl-4 whitespace-nowrap">{formatDateTime(row.occurredAt)}</TableCell>
                    <TableCell className="whitespace-nowrap">{row.actorName || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{auditTableLabel(row.tableName)}</TableCell>
                    <TableCell className="max-w-md">
                      <AuditChanges entry={row} />
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-neutral-500">
                        {row.recordId}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </div>

          <Pagination
            page={page}
            pages={pages}
            total={result.total}
            singular="change"
            plural="changes"
            hrefFor={(target) => pageLink(table, order, target)}
          />
        </>
      )}
    </>
  );
}
