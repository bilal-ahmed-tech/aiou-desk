import { PendingFade } from "@/components/nav-progress";
import type { Metadata } from "next";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import Link from "next/link";
import { cache, Suspense } from "react";
import { Users } from "lucide-react";
import { Avatar } from "@/components/media/avatar";
import { LiveSearch } from "@/components/search/live-search";
import { getStudentPhotoUrls } from "@/components/students/student-photos";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/search/pagination";
import { EmptyState } from "@/components/empty-state";
import { InlineBlock } from "@/components/skeletons";
import { StudentsTableSkeleton } from "@/components/list-skeletons";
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
import { Card } from "@/components/ui/card";
import { InlineError } from "@/components/ui/alert";
import { PageHeader } from "@/components/page-header";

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

/** The count and the list ask the same question; this makes it one database call per request. */
const loadStudents = cache(searchStudents);

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const [, params] = await Promise.all([requireActiveUser(), searchParams]);
  const q = cleanSearch(typeof params.q === "string" ? params.q : "");
  const asked = Number(typeof params.page === "string" ? params.page : "1");
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 10_000 ? asked : 1;


  // The title, the button and the search box are ready at once; the count and the table fill in when the data is.
  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description={
          <Suspense fallback={<InlineBlock className="h-4 w-40" />}>
          <StudentsCount q={q} page={page} />
          </Suspense>
        }
        actions={
          <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
            New enrolment
          </Button>
        }
        live
      />

      <LiveSearch label="Search students" placeholder="Name, CNIC or phone" initial={q} />

      <PendingFade>
        <Suspense fallback={<StudentsTableSkeleton />}>
          <StudentsList q={q} page={page} />
        </Suspense>
      </PendingFade>
    </div>
  );
}

async function StudentsCount({ q, page }: { q: string; page: number }) {
  const result = await loadStudents(q, page);
  if (!result.ok) return null;
  return `${result.total} ${result.total === 1 ? "student" : "students"}${q === "" ? "" : ` matching “${q}”`}.`;
}

async function StudentsList({ q, page }: { q: string; page: number }) {
  const result = await loadStudents(q, page);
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
    <>
      {!result.ok ? (
        <InlineError>
          {result.error}
        </InlineError>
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
          <Card clip>
            <PhoneList label="Students" until="xl">
              {result.rows.map((s) => {
                const admission = admissions.get(s.id);
                const owes = (admission?.balanceDue ?? 0) > 0;
                return (
                  <PhoneRow
                    key={s.id}
                    title={
                      <div className="flex items-center gap-3">
                        <Avatar name={s.fullName} src={photos.get(s.id)} className="size-8 text-[0.6875rem]" />
                        <div className="min-w-0">
                          <Link
                            href={`/students/${s.id}`}
                            className="-my-2 block truncate py-2 underline-offset-2 hover:underline focus-visible:underline"
                          >
                            {s.fullName}
                          </Link>
                          <p className="truncate text-xs font-normal text-muted-foreground">
                            Son/daughter of {s.fatherName}
                          </p>
                        </div>
                      </div>
                    }
                    end={
                      <span className={owes ? "font-medium text-danger-700 dark:text-danger-300" : "text-muted-foreground"}>
                        {admission ? formatRupees(admission.balanceDue) : "—"}
                      </span>
                    }
                    meta={`${admission?.programmeName ?? "No admission yet"} · ${formatPhone(s.phone)}`}
                  />
                );
              })}
            </PhoneList>
            <div className="hidden xl:block">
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
                            className="size-8 text-[0.6875rem]"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/students/${s.id}`}
                              className="-my-2 block truncate py-2 font-medium underline-offset-2 hover:underline focus-visible:underline"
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
          </Card>

          <Pagination
            page={page}
            pages={pages}
            total={result.total}
            singular="student"
            plural="students"
            hrefFor={(target) => pageLink(q, target)}
          />
        </>
      )}
    </>
  );
}
