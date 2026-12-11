import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MessageCircle, Phone, GraduationCap } from "lucide-react";
import { z } from "zod";
import { Avatar } from "@/components/media/avatar";
import { EditStudent } from "@/components/students/edit-student";
import { getStudentPhotoUrls } from "@/components/students/student-photos";
import { StatusBadge } from "@/components/status-badge";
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
import { DOCUMENT_CATEGORIES } from "@/data/labels";
import { getDistrict, getProvince } from "@/data/districts";
import { requireActiveUser } from "@/lib/auth";
import { formatRupees } from "@/lib/format";
import { formatCnic, formatPhone, resolveWhatsapp, whatsappUrl } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Student" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const [, { id }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [student, admissions, documents] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("admission_list")
      .select("admission_id, programme_name, start_session, status, total_due, balance_due")
      .eq("student_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("category, created_at")
      .eq("student_id", id)
      .is("replaced_at", null)
      .order("created_at", { ascending: false }),
  ]);

  if (student.error || admissions.error || documents.error) {
    return (
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        This student could not be loaded. Try again.
      </p>
    );
  }
  if (student.data === null) notFound();
  const s = student.data;
  const whatsapp = resolveWhatsapp(s.whatsapp_mode, s.phone, s.whatsapp_number);

  const photos = await getStudentPhotoUrls([id]);
  const photoUrl = photos.get(id) ?? null;

  // Which document kinds are on file — same tick row as the admission page.
  const docCategories = new Set(documents.data.map((d) => d.category));

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb">
        <Link
          href="/students"
          className="text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          ← All students
        </Link>
      </nav>

      <header className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={s.full_name} src={photoUrl} className="size-16 text-lg" />
            <div className="min-w-0 space-y-1.5">
              <h1 className="text-xl font-semibold tracking-tight break-words">{s.full_name}</h1>
              <p className="text-sm text-muted-foreground">
                Son or daughter of {s.father_name}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs tabular-nums">
                  {formatCnic(s.cnic)}
                </span>
                <a
                  href={`tel:${s.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs tabular-nums transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Phone className="size-3" aria-hidden="true" />
                  {formatPhone(s.phone)}
                </a>
                {whatsapp ? (
                  <a
                    href={whatsappUrl(whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs tabular-nums transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <MessageCircle className="size-3" aria-hidden="true" />
                    {formatPhone(whatsapp)}
                    <span className="sr-only"> (opens WhatsApp)</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {whatsapp ? (
              <Button
                render={
                  <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer" />
                }
              >
                <MessageCircle aria-hidden="true" />
                WhatsApp
              </Button>
            ) : null}
            <Button render={<a href={`tel:${s.phone}`} />} variant={whatsapp ? "outline" : "default"}>
              <Phone aria-hidden="true" />
              Call
            </Button>
            <EditStudent
              student={{
                id: s.id,
                version: s.version,
                fullName: s.full_name,
                fatherName: s.father_name,
                phone: formatPhone(s.phone),
                whatsappMode: s.whatsapp_mode,
                whatsappNumber: s.whatsapp_number ? formatPhone(s.whatsapp_number) : "",
                email: s.email ?? "",
                provinceCode: s.district_code ? (getDistrict(s.district_code)?.provinceCode ?? "") : "",
                districtCode: s.district_code ?? "",
                tehsil: s.tehsil ?? "",
                address: s.address ?? "",
                notes: s.notes ?? "",
                referralName: s.referral_name ?? "",
                referralPhone: s.referral_phone ? formatPhone(s.referral_phone) : "",
              }}
            />
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-6">
          <section aria-labelledby="details-heading" className="space-y-3">
            <h2 id="details-heading" className="text-sm font-semibold">
              Details
            </h2>
            <dl className="divide-y divide-border rounded-lg border border-border bg-card px-4">
              <Row label="CNIC">
                <span className="font-mono tabular-nums">{formatCnic(s.cnic)}</span>
              </Row>
              <Row label="Phone">
                <a
                  href={`tel:${s.phone}`}
                  className="font-mono tabular-nums underline-offset-2 hover:underline"
                >
                  {formatPhone(s.phone)}
                </a>
              </Row>
              <Row label="WhatsApp">
                {whatsapp ? (
                  <a
                    href={whatsappUrl(whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono tabular-nums underline-offset-2 hover:underline"
                  >
                    {formatPhone(whatsapp)}
                    <span className="sr-only"> (opens WhatsApp)</span>
                  </a>
                ) : (
                  "None"
                )}
              </Row>
              {s.email ? <Row label="Email">{s.email}</Row> : null}
              {s.district_code || s.tehsil ? (
                <Row label="Location">
                  {[
                    s.tehsil,
                    s.district_code ? getDistrict(s.district_code)?.name : undefined,
                    s.district_code
                      ? getProvince(getDistrict(s.district_code)?.provinceCode ?? "")?.name
                      : undefined,
                  ]
                    .filter((part): part is string => part !== null && part !== undefined && part !== "")
                    .join(", ")}
                </Row>
              ) : null}
              {s.address ? <Row label="Address">{s.address}</Row> : null}
              {s.referral_name || s.referral_phone ? (
                <Row label="Referred by">
                  {s.referral_name ?? ""}
                  {s.referral_phone ? (
                    <span className="text-muted-foreground">
                      {" "}
                      · <span className="font-mono tabular-nums">{formatPhone(s.referral_phone)}</span>
                    </span>
                  ) : null}
                </Row>
              ) : null}
              {s.notes ? <Row label="Notes">{s.notes}</Row> : null}
            </dl>
          </section>

          <section aria-labelledby="documents-heading" className="space-y-3">
            <h2 id="documents-heading" className="text-sm font-semibold">
              Documents
            </h2>
            <ul
              aria-label="Which documents are on file"
              className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-lg border border-border bg-card px-4 py-3 text-xs"
            >
              {DOCUMENT_CATEGORIES.filter((c) => c.value !== "other").map((c) => {
                const have = docCategories.has(c.value);
                return (
                  <li
                    key={c.value}
                    className={have ? "text-foreground" : "text-muted-foreground"}
                  >
                    <Check
                      className={`mr-1 inline size-3.5 align-[-0.125em] ${
                        have ? "text-success-700 dark:text-success-300" : "opacity-40"
                      }`}
                      aria-hidden="true"
                    />
                    {c.label}
                    <span className="sr-only">{have ? ", on file" : ", missing"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section aria-labelledby="adm-heading" className="space-y-3">
          <h2 id="adm-heading" className="text-sm font-semibold">
            Admissions
          </h2>
          {admissions.data.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No admissions yet"
              action={
                <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
                  New enrolment
                </Button>
              }
            >
              Enrol this student in a programme to start an admission.
            </EmptyState>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <Table className="min-w-[28rem]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={`${HEAD} pl-4`}>Programme</TableHead>
                    <TableHead className={HEAD}>Status</TableHead>
                    <TableHead className={HEAD}>Balance</TableHead>
                    <TableHead className={`${HEAD} pr-4 text-right`}>Total due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admissions.data.map((a, index) => (
                    <TableRow key={a.admission_id ?? index} className="h-12 hover:bg-muted/30 transition-colors">
                      <TableCell className="pl-4">
                        <Link
                          href={`/admissions/${a.admission_id ?? ""}`}
                          className="font-medium underline-offset-2 hover:underline focus-visible:underline"
                        >
                          {a.programme_name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {a.start_session ? formatSession(a.start_session) : ""}
                        </p>
                      </TableCell>
                      <TableCell>{a.status ? <StatusBadge status={a.status} /> : null}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {formatRupees(Number(a.balance_due ?? 0))}
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {formatRupees(Number(a.total_due ?? 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
