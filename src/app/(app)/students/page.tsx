import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users, X } from "lucide-react";
import { Avatar } from "@/components/media/avatar";
import { getStudentPhotoUrls } from "@/components/students/student-photos";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import { formatRupees } from "@/lib/format";
import { formatCnic, formatPhone } from "@/lib/identity";
import { cleanSearch, searchStudents, STUDENTS_PER_PAGE } from "@/lib/students";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Students" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

function pageLink(q: string, page: number): string {
  const params = new URLSearchParams();
  if (q !== "") params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text === "" ? "/students" : `/students?${text}`;
}

interface AdmissionSummary {
  programmeName: string | null;
  balanceDue: number;
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const [, params] = await Promise.all([requireActiveUser(), searchParams]);
  const q = cleanSearch(typeof params.q === "string" ? params.q : "");
  const asked = Number(typeof params.page === "string" ? params.page : "1");
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 10_000 ? asked : 1;

  const result = await searchStudents(q, page);
  const pages = result.ok ? Math.max(1, Math.ceil(result.total / STUDENTS_PER_PAGE)) : 1;

  // One extra query each: every photo path and every admission for this page of
  // students, signed/bucketed once. Keeps the list fast no matter the page size.
  let photos = new Map<string, string>();
  const admissions = new Map<string, AdmissionSummary>();
  if (result.ok && result.rows.length > 0) {
    const ids = result.rows.map((s) => s.id);
    const supabase = await createClient();
    const [photoMap, admissionRows] = await Promise.all([
      getStudentPhotoUrls(ids),
      supabase
        .from("admission_list")
        .select("student_id, programme_name, balance_due, created_at")
        .in("student_id", ids)
        .order("created_at", { ascending: false }),
    ]);
    photos = photoMap;
    for (const row of admissionRows.data ?? []) {
      if (row.student_id === null || admissions.has(row.student_id)) continue;
      admissions.set(row.student_id, {
        programmeName: row.programme_name,
        balanceDue: Number(row.balance_due ?? 0),
      });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Students</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {result.ok
              ? `${result.total} ${result.total === 1 ? "student" : "students"}${q === "" ? "" : ` matching “${q}”`}.`
              : ""}
          </p>
        </div>
        <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
          New enrolment
        </Button>
      </header>

      <form action="/students" method="get" role="search" className="flex max-w-lg gap-2">
        <label htmlFor="student-search" className="sr-only">
          Search by name, CNIC or phone
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id="student-search"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={60}
            placeholder="Name, CNIC or phone"
            className="h-10 w-full rounded-lg border border-input bg-background pr-9 pl-9 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          {q === "" ? null : (
            <Link
              href="/students"
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : result.rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q === "" ? "No students yet" : "No students match"}
          action={
            q === "" ? (
              <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
                New enrolment
              </Button>
            ) : (
              <Button variant="outline" render={<Link href="/students" />} nativeButton={false}>
                Clear search
              </Button>
            )
          }
        >
          {q === ""
            ? "Enrol your first student to start keeping records."
            : `Nothing found for “${q}”. Try a different name, CNIC or phone.`}
        </EmptyState>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table className="min-w-[44rem]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>Student</TableHead>
                  <TableHead className={HEAD}>CNIC</TableHead>
                  <TableHead className={HEAD}>Phone</TableHead>
                  <TableHead className={HEAD}>Programme</TableHead>
                  <TableHead className={`${HEAD} pr-4 text-right`}>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((s) => {
                  const admission = admissions.get(s.id);
                  return (
                    <TableRow key={s.id} className="h-12 hover:bg-muted/30 transition-colors">
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={s.fullName}
                            src={photos.get(s.id)}
                            className="size-8 text-[0.65rem]"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/students/${s.id}`}
                              className="block truncate font-medium underline-offset-2 hover:underline focus-visible:underline"
                            >
                              {s.fullName}
                            </Link>
                            <p className="truncate text-xs text-muted-foreground">
                              Son/daughter of {s.fatherName}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {formatCnic(s.cnic)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {formatPhone(s.phone)}
                      </TableCell>
                      <TableCell className="max-w-48 truncate text-sm">
                        {admission?.programmeName ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={`pr-4 text-right font-mono text-xs tabular-nums ${
                          (admission?.balanceDue ?? 0) > 0
                            ? "font-medium text-danger-700 dark:text-danger-300"
                            : "text-muted-foreground"
                        }`}
                      >
                        {admission ? formatRupees(admission.balanceDue) : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {pages > 1 ? (
            <nav
              aria-label="Pages"
              className="flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <span className="text-muted-foreground">
                Page {page} of {pages} · {result.total}{" "}
                {result.total === 1 ? "student" : "students"}
              </span>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={pageLink(q, page - 1)} />}
                    nativeButton={false}
                  >
                    Previous
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    Previous
                  </Button>
                )}
                {page < pages ? (
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={pageLink(q, page + 1)} />}
                    nativeButton={false}
                  >
                    Next
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    Next
                  </Button>
                )}
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
