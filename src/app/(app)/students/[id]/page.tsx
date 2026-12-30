import { ScrollActiveIntoView } from "@/components/scroll-active";
import { EducationSection } from "@/components/education/education-section";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { isEducationLevel } from "@/lib/education";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, FileDown, GraduationCap, MessageCircle, Phone, Plus } from "lucide-react";
import { z } from "zod";
import { DocumentUpload } from "@/components/admission/document-controls";
import { DocumentActions, DocumentThumb, PhotoPreview } from "@/components/documents/document-viewer";
import { Avatar } from "@/components/media/avatar";
import { EditStudent } from "@/components/students/edit-student";
import { getStudentPhotoUrls } from "@/components/students/student-photos";
import { Block, TableCardSkeleton } from "@/components/skeletons";
import { StatusBadge } from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { StudentPayments } from "@/components/students/student-payments";
import { getPaymentsForAdmissions } from "@/lib/payments";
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
import { formatBytes } from "@/lib/documents";
import { DownloadButton } from "@/components/reports/download-button";
import { formatDate, formatRupees } from "@/lib/format";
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

const TABS = [
  { key: "information", label: "Information" },
  { key: "admissions", label: "Admissions" },
  { key: "payments", label: "Payments" },
  { key: "education", label: "Education" },
  { key: "documents", label: "Documents" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <dl className="divide-y divide-border px-4">{children}</dl>
    </section>
  );
}

const NOT_GIVEN = <span className="text-muted-foreground">Not given</span>;

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [user, { id }, query] = await Promise.all([requireActiveUser(), params, searchParams]);
  const asked = typeof query.tab === "string" ? query.tab : "";
  const tab: TabKey = TABS.some((t) => t.key === asked) ? (asked as TabKey) : "information";
  if (!z.uuid().safeParse(id).success) notFound();

  // The way back is ready at once; the student's record fills in behind a skeleton.
  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb">
        <Link
          href="/students"
          className="text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          ← All students
        </Link>
      </nav>
      <Suspense fallback={<StudentSkeleton />}>
        <StudentContent id={id} tab={tab} owner={user.role === "owner"} />
      </Suspense>
    </div>
  );
}

function StudentSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading student">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Block className="size-14 rounded-full sm:size-16" />
            <div className="space-y-2">
              <Block className="h-6 w-48" />
              <Block className="h-4 w-36" />
            </div>
          </div>
          <div className="flex gap-2">
            <Block className="h-9 w-24" />
            <Block className="h-9 w-20" />
          </div>
        </div>
      </div>
      <Block className="h-10 w-full max-w-xl" />
      <TableCardSkeleton rows={6} label="Loading student" />
    </div>
  );
}

/** The photo is signed separately, so it never holds up the rest of the page: initials first, then the picture. */
async function StudentAvatar({ id, name }: { id: string; name: string }) {
  const photoUrl = (await getStudentPhotoUrls([id])).get(id) ?? null;
  return photoUrl ? (
    <PhotoPreview src={photoUrl} name={name}>
      <Avatar name={name} src={photoUrl} className="size-14 text-lg sm:size-16" />
    </PhotoPreview>
  ) : (
    <Avatar name={name} src={null} className="size-14 text-lg sm:size-16" />
  );
}

/** The payments tab is the slowest, so it fills in on its own. */
async function PaymentsTab({
  admissionIds,
  programmeByAdmission,
  balanceTotal,
}: {
  admissionIds: string[];
  programmeByAdmission: Map<string, string>;
  balanceTotal: number;
}) {
  const payments = await getPaymentsForAdmissions(admissionIds);
  return <StudentPayments payments={payments} programmeByAdmission={programmeByAdmission} balanceTotal={balanceTotal} />;
}

async function StudentContent({ id, tab, owner }: { id: string; tab: TabKey; owner: boolean }) {
  const supabase = await createClient();
  const [student, admissions, documents, education] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("admission_list")
      .select("admission_id, programme_name, start_session, status, total_due, balance_due")
      .eq("student_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id, category, other_name, original_name, mime_type, size_bytes, created_at")
      .eq("student_id", id)
      .is("replaced_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("student_education")
      .select(
        "id, level, degree_name, institute, roll_no, passing_year, obtained_marks, total_marks, grade, document_id",
      )
      .eq("student_id", id)
      .order("passing_year", { ascending: false }),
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

  const certificateIds = education.error
    ? []
    : education.data.flatMap((row) => (row.document_id === null ? [] : [row.document_id]));
  const certificateDocs =
    certificateIds.length === 0
      ? null
      : await supabase.from("documents").select("id, mime_type").in("id", certificateIds);
  const certificateMime = new Map((certificateDocs?.data ?? []).map((d) => [d.id, d.mime_type]));

  const admissionIds = admissions.data.flatMap((a) => (a.admission_id ? [a.admission_id] : []));
  const programmeByAdmission = new Map(
    admissions.data.flatMap((a) => (a.admission_id ? [[a.admission_id, a.programme_name ?? "Admission"] as const] : [])),
  );

  // Which document kinds are on file — same tick row as the admission page.
  const docCategories = new Set(documents.data.map((d) => d.category));

  const balanceTotal = admissions.data.reduce((sum, a) => sum + Number(a.balance_due ?? 0), 0);
  const location = [
                    s.tehsil,
                    s.district_code ? getDistrict(s.district_code)?.name : undefined,
                    s.district_code
                      ? getProvince(getDistrict(s.district_code)?.provinceCode ?? "")?.name
                      : undefined,
                  ]
                    .filter((part): part is string => part !== null && part !== undefined && part !== "")
                    .join(", ");

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Suspense fallback={<Avatar name={s.full_name} src={null} className="size-14 text-lg sm:size-16" />}>
              <StudentAvatar id={id} name={s.full_name} />
            </Suspense>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight break-words">{s.full_name}</h1>
              <p className="text-sm text-muted-foreground">
                {admissions.data.length === 0
                  ? "No admissions yet"
                  : `${admissions.data.length} ${admissions.data.length === 1 ? "admission" : "admissions"}`}
                {balanceTotal > 0 ? ` · ${formatRupees(balanceTotal)} to collect` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {whatsapp ? (
              <Button
                nativeButton={false}
                render={
                  <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer" />
                }
              >
                <MessageCircle aria-hidden="true" />
                WhatsApp
              </Button>
            ) : null}
            <Button nativeButton={false} render={<a href={`tel:${s.phone}`} />} variant={whatsapp ? "outline" : "default"}>
              <Phone aria-hidden="true" />
              Call
            </Button>
            <Link href={`/enrolments/new?student=${s.id}`} className={buttonVariants({ variant: "outline" })}>
              <Plus aria-hidden="true" />
              New programme
            </Link>
            <EditStudent
              canEditCnic={owner}
              student={{
                id: s.id,
                cnic: formatCnic(s.cnic),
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
            {owner ? (
              <DownloadButton href={`/students/${s.id}/export`} filename={`student-${s.id.slice(0, 8)}.json`}>
                <FileDown aria-hidden="true" />
                Download data
              </DownloadButton>
            ) : null}
          </div>
        </div>

        {/* Sections of this one student. Plain links, so the address says which one is open. */}
        <nav aria-label="Student sections" className="relative -mb-4 mt-5 flex gap-0.5 overflow-x-auto scroll-x snap-strip sm:-mb-6 sm:gap-1 md:gap-0 lg:gap-1">
          {TABS.map((t) => {
            const active = t.key === tab;
            return (
              <Link
                key={t.key}
                href={t.key === "information" ? `/students/${id}` : `/students/${id}?tab=${t.key}`}
                aria-current={active ? "page" : undefined}
                className={`-mb-px shrink-0 border-b-2 px-1.5 py-3 text-center text-[13px] font-medium transition-colors duration-150 ease-out-quint sm:px-3 sm:text-sm md:px-1 md:text-[13px] lg:px-3 lg:text-sm ${
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
                {t.key === "education" && education.data !== null && education.data.length > 0 ? (
                  <span className="ml-1.5 hidden text-xs tabular-nums text-muted-foreground sm:inline">
                    {education.data.length}
                  </span>
                ) : null}
                {t.key === "admissions" && admissions.data.length > 0 ? (
                  <span className="ml-1.5 hidden text-xs tabular-nums text-muted-foreground sm:inline">
                    {admissions.data.length}
                  </span>
                ) : null}
              </Link>
            );
          })}
          <ScrollActiveIntoView />
        </nav>
      </header>

      {tab === "information" ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card title="Identity">
            <Row label="Full name">{s.full_name}</Row>
            <Row label="Father">{s.father_name}</Row>
            <Row label="CNIC">
              <span className="font-mono tabular-nums">{formatCnic(s.cnic)}</span>
            </Row>
          </Card>
          <Card title="Contact">
            <Row label="Phone">
              <a href={`tel:${s.phone}`} className="font-mono tabular-nums underline-offset-2 hover:underline">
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
            <Row label="Email">{s.email ?? NOT_GIVEN}</Row>
          </Card>
          <Card title="Where they live">
            <Row label="Area">{location === "" ? NOT_GIVEN : location}</Row>
            <Row label="Address">{s.address ?? NOT_GIVEN}</Row>
          </Card>
          <Card title="Referral and notes">
            <Row label="Referred by">
              {s.referral_name || s.referral_phone ? (
                <>
                  {s.referral_name ?? ""}
                  {s.referral_phone ? (
                    <span className="text-muted-foreground">
                      {s.referral_name ? " · " : ""}
                      <span className="font-mono tabular-nums">{formatPhone(s.referral_phone)}</span>
                    </span>
                  ) : null}
                </>
              ) : (
                NOT_GIVEN
              )}
            </Row>
            <Row label="Notes">{s.notes ?? NOT_GIVEN}</Row>
          </Card>
        </div>
      ) : null}

      {tab === "admissions" ? (
        admissions.data.length === 0 ? (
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
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <PhoneList label="Admissions" until="lg">
              {admissions.data.map((a, index) => (
                <PhoneRow
                  key={a.admission_id ?? index}
                  title={
                    <Link
                      href={`/admissions/${a.admission_id ?? ""}`}
                      className="underline-offset-2 hover:underline focus-visible:underline"
                    >
                      {a.programme_name}
                    </Link>
                  }
                  end={<span className="font-medium">{formatRupees(Number(a.balance_due ?? 0))}</span>}
                  meta={`${a.start_session ? formatSession(a.start_session) : ""} · Total due ${formatRupees(Number(a.total_due ?? 0))}`}
                >
                  {a.status ? (
                    <div className="mt-1.5">
                      <StatusBadge status={a.status} />
                    </div>
                  ) : null}
                </PhoneRow>
              ))}
            </PhoneList>
            <div className="hidden lg:block">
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
                  <TableRow key={a.admission_id ?? index} className="h-12 transition-colors hover:bg-muted/30">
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
          </div>
        )
      ) : null}

      {tab === "payments" ? (
        <Suspense fallback={<TableCardSkeleton rows={5} label="Loading payments" />}>
          <PaymentsTab
            admissionIds={admissionIds}
            programmeByAdmission={programmeByAdmission}
            balanceTotal={balanceTotal}
          />
        </Suspense>
      ) : null}

      {tab === "education" ? (
        education.error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            The education list could not be loaded. Try again.
          </p>
        ) : (
          <EducationSection
            studentId={id}
            items={education.data.map((row) => ({
              id: row.id,
              documentId: row.document_id,
              documentMime: row.document_id === null ? null : (certificateMime.get(row.document_id) ?? null),
              level: isEducationLevel(row.level) ? row.level : "other",
              degreeName: row.degree_name ?? "",
              institute: row.institute,
              rollNo: row.roll_no ?? "",
              passingYear: String(row.passing_year),
              obtainedMarks: row.obtained_marks === null ? "" : String(row.obtained_marks),
              totalMarks: row.total_marks === null ? "" : String(row.total_marks),
              grade: row.grade ?? "",
            }))}
          />
        )
      ) : null}

      {tab === "documents" ? (
        <section aria-labelledby="documents-heading" className="space-y-3">
          <h2 id="documents-heading" className="sr-only">
            Documents
          </h2>
          <ul
            aria-label="Which documents are on file"
            className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2"
          >
            {DOCUMENT_CATEGORIES.filter((c) => c.value !== "other").map((c) => {
              const have = docCategories.has(c.value);
              return (
                <li
                  key={c.value}
                  className={`flex items-center gap-2.5 bg-card px-4 py-3 text-sm ${
                    have ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Check
                    className={`size-4 ${have ? "text-success-700 dark:text-success-300" : "opacity-30"}`}
                    aria-hidden="true"
                  />
                  {c.label}
                  <span className="ml-auto text-xs">{have ? "On file" : "Missing"}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              JPG, PNG, WebP or PDF, up to 5 MB. Uploading again replaces the earlier file of that kind.
            </p>
            <DocumentUpload studentId={id} />
          </div>
          {documents.data.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {documents.data.map((doc) => {
                const label =
                  doc.category === "other"
                    ? (doc.other_name ?? "Other")
                    : (DOCUMENT_CATEGORIES.find((c) => c.value === doc.category)?.label ?? doc.category);
                return (
                  <li key={doc.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm">
                    <DocumentThumb documentId={doc.id} mime={doc.mime_type} label={label} />
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="font-medium text-foreground">{label}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doc.original_name ?? "File"}, {formatBytes(doc.size_bytes)}, added {formatDate(doc.created_at)}
                      </p>
                    </div>
                    <div className="ml-auto">
                      <DocumentActions documentId={doc.id} mime={doc.mime_type} label={label} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
