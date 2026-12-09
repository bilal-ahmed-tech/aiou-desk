import type { Metadata } from "next";
import Link from "next/link";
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
import { formatCnic, formatPhone } from "@/lib/identity";
import { cleanSearch, searchStudents, STUDENTS_PER_PAGE } from "@/lib/students";

export const metadata: Metadata = { title: "Students" };

const HEAD = "text-xs font-medium tracking-wide text-neutral-600 uppercase";

function pageLink(q: string, page: number): string {
  const params = new URLSearchParams();
  if (q !== "") params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text === "" ? "/students" : `/students?${text}`;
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

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Students</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {result.ok ? `${result.total} ${result.total === 1 ? "student" : "students"}${q === "" ? "" : ` matching "${q}"`}.` : ""}
          </p>
        </div>
        <Button render={<Link href="/enrolments/new" />}>New enrolment</Button>
      </header>

      <form action="/students" method="get" role="search" className="flex max-w-lg gap-2">
        <label htmlFor="student-search" className="sr-only">
          Search by name, CNIC or phone
        </label>
        <input
          id="student-search"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={60}
          placeholder="Name, CNIC or phone"
          className="h-9 min-w-0 flex-1 rounded-sm border border-neutral-300 bg-card px-3 text-sm outline-none focus-visible:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-600/30"
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : result.rows.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
          {q === "" ? "No students yet." : "No student matches that search."}
        </p>
      ) : (
        <>
          <div className="rounded-lg border border-neutral-200 bg-card">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>Name</TableHead>
                  <TableHead className={HEAD}>Father</TableHead>
                  <TableHead className={HEAD}>CNIC</TableHead>
                  <TableHead className={`${HEAD} pr-4`}>Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((s) => (
                  <TableRow key={s.id} className="h-9">
                    <TableCell className="pl-4">
                      <Link href={`/students/${s.id}`} className="font-medium underline-offset-2 hover:underline focus-visible:underline">
                        {s.fullName}
                      </Link>
                    </TableCell>
                    <TableCell>{s.fatherName}</TableCell>
                    <TableCell className="font-mono tabular-nums">{formatCnic(s.cnic)}</TableCell>
                    <TableCell className="pr-4 font-mono tabular-nums">{formatPhone(s.phone)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {pages > 1 ? (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">
                Page {page} of {pages}
              </span>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Button variant="outline" size="sm" render={<Link href={pageLink(q, page - 1)} />}>
                    Previous
                  </Button>
                ) : null}
                {page < pages ? (
                  <Button variant="outline" size="sm" render={<Link href={pageLink(q, page + 1)} />}>
                    Next
                  </Button>
                ) : null}
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
