import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EditStudent } from "@/components/students/edit-student";
import { StatusBadge } from "@/components/status-badge";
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
import { formatCnic, formatPhone, resolveWhatsapp, whatsappUrl } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Student" };

const HEAD = "text-xs font-medium tracking-wide text-neutral-600 uppercase";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-neutral-600">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const [, { id }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [student, admissions] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("admission_list")
      .select("admission_id, programme_name, start_session, status, total_due, balance_due")
      .eq("student_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (student.error || admissions.error) {
    return (
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        This student could not be loaded. Try again.
      </p>
    );
  }
  if (student.data === null) notFound();
  const s = student.data;
  const whatsapp = resolveWhatsapp(s.whatsapp_mode, s.phone, s.whatsapp_number);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/students" className="text-sm text-neutral-600 underline-offset-2 hover:underline">
            All students
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">{s.full_name}</h1>
          <p className="mt-1 text-sm text-neutral-600">Son or daughter of {s.father_name}</p>
        </div>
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
            address: s.address ?? "",
            notes: s.notes ?? "",
          }}
        />
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-labelledby="details-heading" className="space-y-3">
          <h2 id="details-heading" className="text-sm font-semibold">
            Details
          </h2>
          <dl className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card px-4">
            <Row label="CNIC">
              <span className="font-mono tabular-nums">{formatCnic(s.cnic)}</span>
            </Row>
            <Row label="Phone">
              <a href={`tel:${s.phone}`} className="font-mono tabular-nums underline-offset-2 hover:underline">
                {formatPhone(s.phone)}
              </a>
            </Row>
            <Row label="WhatsApp">
              {whatsapp ? (
                <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer" className="font-mono tabular-nums underline-offset-2 hover:underline">
                  {formatPhone(whatsapp)}
                  <span className="sr-only"> (opens WhatsApp)</span>
                </a>
              ) : (
                "None"
              )}
            </Row>
            {s.email ? <Row label="Email">{s.email}</Row> : null}
            {s.address ? <Row label="Address">{s.address}</Row> : null}
            {s.notes ? <Row label="Notes">{s.notes}</Row> : null}
          </dl>
        </section>

        <section aria-labelledby="adm-heading" className="space-y-3">
          <h2 id="adm-heading" className="text-sm font-semibold">
            Admissions
          </h2>
          {admissions.data.length === 0 ? (
            <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
              No admissions yet.
            </p>
          ) : (
            <div className="rounded-lg border border-neutral-200 bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={`${HEAD} pl-4`}>Programme</TableHead>
                    <TableHead className={HEAD}>Status</TableHead>
                    <TableHead className={`${HEAD} pr-4 text-right`}>Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admissions.data.map((a, index) => (
                    <TableRow key={a.admission_id ?? index} className="h-10">
                      <TableCell className="pl-4">
                        <Link href={`/admissions/${a.admission_id ?? ""}`} className="font-medium underline-offset-2 hover:underline">
                          {a.programme_name}
                        </Link>
                        <p className="text-xs text-neutral-600">{a.start_session ? formatSession(a.start_session) : ""}</p>
                      </TableCell>
                      <TableCell>{a.status ? <StatusBadge status={a.status} /> : null}</TableCell>
                      <TableCell className="pr-4 text-right font-mono tabular-nums">{formatRupees(Number(a.balance_due ?? 0))}</TableCell>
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
