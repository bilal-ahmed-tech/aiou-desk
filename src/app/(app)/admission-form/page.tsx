import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdmissionFormSheet } from "@/components/admission/admission-form-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireActiveUser } from "@/lib/auth";
import { findFormChoices, loadAdmissionForm } from "@/lib/admission-form";
import { cleanSearch } from "@/lib/students";

export const metadata: Metadata = { title: "Print admission form" };

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { searchParams: Promise<{ q?: string | string[]; admission?: string | string[] }> };

export default function AdmissionFormPage(props: Props) {
  return (
    <Suspense fallback={<div className="h-72 rounded-xl border border-border bg-card" aria-hidden="true" />}>
      <AdmissionFormContent {...props} />
    </Suspense>
  );
}

async function AdmissionFormContent({ searchParams }: Props) {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/dashboard");

  const params = await searchParams;
  const q = cleanSearch(typeof params.q === "string" ? params.q : "");
  const asked = typeof params.admission === "string" && ID.test(params.admission) ? params.admission : null;

  const [choices, chosen] = await Promise.all([
    findFormChoices(q),
    asked === null ? Promise.resolve(null) : loadAdmissionForm(asked),
  ]);

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header className="print:hidden">
        <h1 className="text-xl font-semibold tracking-tight">Print admission form</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Pick an admission to preview the form. It shows the student details, programme, education and
          photo, like a board admission slip. No fees, commission or notes are shown. Anything not filled in is left blank.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
        <aside aria-label="Choose an admission" className="h-fit space-y-4 rounded-xl border border-border bg-card p-4 print:hidden">
          <form action="/admission-form" method="get" className="space-y-1.5">
            <Label htmlFor="form-search">Name or phone</Label>
            <div className="flex gap-2">
              <Input id="form-search" name="q" defaultValue={q} placeholder="Search students" autoComplete="off" />
              <Button type="submit" variant="outline">
                Search
              </Button>
            </div>
          </form>
          {choices.ok ? (
            choices.rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No admissions match.</p>
            ) : (
              <ul className="space-y-1">
                {choices.rows.map((c) => (
                  <li key={c.admissionId}>
                    <Link
                      href={`/admission-form?${new URLSearchParams({ ...(q ? { q } : {}), admission: c.admissionId }).toString()}`}
                      aria-current={c.admissionId === asked ? "true" : undefined}
                      className="block min-h-11 rounded-md border border-border px-3 py-2 text-sm hover:bg-muted aria-[current=true]:border-primary aria-[current=true]:bg-muted"
                    >
                      <span className="block font-medium">{c.studentName}</span>
                      <span className="block text-xs text-muted-foreground">{c.programmeName}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {choices.error}
            </p>
          )}
        </aside>

        <section aria-label="Preview" className="min-w-0">
          {chosen === null ? (
            <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground print:hidden">
              Choose an admission to see the form here.
            </p>
          ) : chosen.ok ? (
            <AdmissionFormSheet form={chosen.form} today={new Date().toISOString().slice(0, 10)} />
          ) : (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {chosen.error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
