import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { Field } from "@/components/enrolment/field";
import { ADMISSION_STATUSES, WHATSAPP_MODES, labelOf, type UserRole } from "@/data/labels";
import { getCampus } from "@/data/campuses";
import { getDistrict } from "@/data/districts";
import { getProgramme } from "@/data/programmes";
import {
  deliveryOf,
  previewFor,
  semesterLabels,
  type FormState,
  type SuggestedFee,
} from "@/lib/enrolment";
import { formatRupees } from "@/lib/format";
import { formatCnic, formatPhone } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";

const HEAD = "text-xs font-medium tracking-wide text-neutral-600 uppercase";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/** Step 4: everything in one place to check before saving. */
export function StepReview({
  state,
  role,
  suggestions,
  onChange,
}: {
  state: FormState;
  role: UserRole;
  suggestions: readonly SuggestedFee[];
  onChange: (patch: Partial<FormState>) => void;
}) {
  const owner = role === "owner";
  const programme = getProgramme(state.programmeCode);
  const faceToFace = programme !== undefined && deliveryOf(programme) === "face_to_face";
  const { preview } = previewFor(state, role, suggestions);
  const labels = semesterLabels(state);
  const student = state.studentKind === "existing" ? state.existing : null;

  return (
    <div className="space-y-6">
      <h2 className="text-base font-semibold">Review</h2>

      <div className="grid gap-x-8 lg:grid-cols-2">
        <dl className="divide-y divide-neutral-200">
          <Row label="Student">
            {student ? (
              <>
                <p className="font-medium">{student.fullName}</p>
                <p className="text-neutral-600">
                  Father: {student.fatherName} · {formatPhone(student.phone)}
                </p>
                <p className="text-neutral-600">Already saved</p>
              </>
            ) : (
              <>
                <p className="font-medium">{state.fullName.trim()}</p>
                <p className="text-neutral-600">Father: {state.fatherName.trim()}</p>
              </>
            )}
          </Row>
          {student ? null : (
            <>
              <Row label="CNIC or B-Form">
                <span className="font-mono tabular-nums">{formatCnic(state.cnic)}</span>
              </Row>
              <Row label="Phone">
                <span className="font-mono tabular-nums">{formatPhone(state.phone)}</span>
                <span className="text-neutral-600">
                  {" "}
                  · WhatsApp: {labelOf(WHATSAPP_MODES, state.whatsappMode).toLowerCase()}
                  {state.whatsappMode === "different" ? ` (${state.whatsappNumber})` : ""}
                </span>
              </Row>
              {state.email.trim() !== "" ? <Row label="Email">{state.email.trim()}</Row> : null}
              {state.districtCode !== "" ? (
                <Row label="District">{getDistrict(state.districtCode)?.name}</Row>
              ) : null}
            </>
          )}
        </dl>

        <dl className="divide-y divide-neutral-200 border-t border-neutral-200 lg:border-t-0">
          <Row label="Programme">{programme?.fullName}</Row>
          {faceToFace ? <Row label="Campus">{getCampus(state.campusCode)?.name}</Row> : null}
          <Row label="Starting session">{formatSession(state.startSession)}</Row>
          <Row label="Semesters">
            {state.semesterCount}
            <span className="ml-2 text-neutral-600">Fees recorded for the first year only</span>
          </Row>
          <Row label="Status">
            <StatusBadge status={state.status} />
            <span className="ml-2 text-neutral-600">
              {ADMISSION_STATUSES.find((item) => item.value === state.status)?.help}
            </span>
          </Row>
        </dl>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} pl-4`}>Semester</TableHead>
              <TableHead className={`${HEAD} text-right`}>Student fee</TableHead>
              <TableHead className={`${HEAD} text-right`}>Discount</TableHead>
              <TableHead className={`${HEAD} ${owner ? "text-right" : "pr-4 text-right"}`}>
                Student pays
              </TableHead>
              {owner ? <TableHead className={`${HEAD} text-right`}>AIOU fee</TableHead> : null}
              {owner ? <TableHead className={`${HEAD} pr-4 text-right`}>Commission</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.semesters.map((semester, index) => (
              <TableRow key={index} className="h-9">
                <TableCell className="pl-4">
                  Semester {index + 1}
                  <span className="ml-2 text-xs text-neutral-600">{labels[index]}</span>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatRupees(semester.studentFee)}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {semester.discount > 0 ? `−${formatRupees(semester.discount)}` : "–"}
                </TableCell>
                <TableCell
                  className={`text-right font-mono font-medium tabular-nums ${owner ? "" : "pr-4"}`}
                >
                  {formatRupees(semester.studentFee - semester.discount)}
                </TableCell>
                {owner ? (
                  <TableCell className="text-right font-mono tabular-nums">
                    {semester.aiouFee === null ? "Not known" : formatRupees(semester.aiouFee)}
                  </TableCell>
                ) : null}
                {owner ? (
                  <TableCell className="pr-4 text-right font-mono tabular-nums">
                    {semester.commission === null ? "Not known" : formatRupees(semester.commission)}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-neutral-200 px-4 py-3">
          <span className="font-semibold">Student will pay</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {formatRupees(preview.studentWillPay)}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="AIOU student ID" htmlFor="aiouStudentId" optional hint="Add it later if AIOU has not given one yet.">
          <Input
            id="aiouStudentId"
            autoComplete="off"
            className="font-mono tabular-nums"
            value={state.aiouStudentId}
            onChange={(event) => onChange({ aiouStudentId: event.target.value })}
          />
        </Field>
        <Field label="Notes about this admission" htmlFor="admissionNotes" optional className="sm:col-span-2">
          <Textarea
            id="admissionNotes"
            rows={2}
            value={state.admissionNotes}
            onChange={(event) => onChange({ admissionNotes: event.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}
