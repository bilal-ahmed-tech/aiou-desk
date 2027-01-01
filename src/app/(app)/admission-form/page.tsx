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
import { Card } from "@/components/ui/card";
import { InlineError } from "@/components/ui/alert";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = { title: "Print admission form" };

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { searchParams: Promise<{ q?: string | string[]; admission?: string | string[] }> };

export default function AdmissionFormPage(props: Props) {
  return (
    <Suspense fallback={<Card className="h-72" aria-hidden="true" />}>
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
    <div className="space-y-6">
      <PageHeader
        title="Print admission form"
        description="Pick an admission to preview the form. It shows the student details, programme, education and photo, like a board admission slip. No fees, commission or notes are shown. Anything not filled in is left blank."
        wide
        className="print:hidden"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
        <Card as="aside" aria-label="Choose an admission" className="h-fit space-y-4 p-4 print:hidden">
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
            <InlineError>
              {choices.error}
            </InlineError>
          )}
        </Card>

        <section aria-label="Preview" className="min-w-0">
          {chosen === null ? (
            <EmptyState layout="note" title="Choose an admission to see the form here." className="print:hidden" />
          ) : chosen.ok ? (
            <AdmissionFormSheet form={chosen.form} today={new Date().toISOString().slice(0, 10)} />
          ) : (
            <InlineError>
              {chosen.error}
            </InlineError>
          )}
        </section>
      </div>
    </div>
  );
}
