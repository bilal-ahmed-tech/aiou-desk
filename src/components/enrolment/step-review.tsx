import { termTitle, termWord } from "@/lib/terms";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { FileDropzone } from "@/components/media/file-dropzone";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
import { ADMISSION_STATUSES, WHATSAPP_MODES, labelOf, type UserRole } from "@/data/labels";
import { getCampus } from "@/data/campuses";
import { getDistrict, getProvince } from "@/data/districts";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { getProgramme } from "@/data/programmes";
import {
  deliveryOf,
  previewFor,
  semesterLabels,
  type Errors,
  type FormState,
  type SuggestedFee,
  billedCount,
  termCountOf,
  termsOf,
} from "@/lib/enrolment";
import { formatRupees } from "@/lib/format";
import { formatCnic, formatPhone } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const METHOD_ITEMS = PAYMENT_METHODS.map((method) => ({ value: method.value, label: method.label }));
const FILE_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  );
}

/** Step 4: everything in one place to check before saving. */
/** One line under the semester count that says how many semesters have a fee recorded now. */
function feeScopeNote(state: FormState): string {
  const total = termCountOf(state) ?? 0;
  const terms = termsOf(state);
  const count = billedCount(total, state.feeScope, terms);
  if (count >= total) return `Fees recorded for every ${termWord(terms, 1)}`;
  return `Fees recorded for the first ${count} of ${total} ${termWord(terms, total)}`;
}

export function StepReview({
  state,
  role,
  suggestions,
  errors,
  today,
  onChange,
}: {
  state: FormState;
  role: UserRole;
  suggestions: readonly SuggestedFee[];
  errors: Errors;
  /** "2026-12-09" in Pakistan time, worked out on the server. */
  today: string;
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

      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Student</h3>
          <dl className="divide-y divide-border rounded-lg border border-border px-4">
          <Row label="Student">
            {student ? (
              <>
                <p className="font-medium">{student.fullName}</p>
                <p className="text-muted-foreground">
                  Father: {student.fatherName} · {formatPhone(student.phone)}
                </p>
                <p className="text-muted-foreground">Already saved</p>
              </>
            ) : (
              <>
                <p className="font-medium">{state.fullName.trim()}</p>
                <p className="text-muted-foreground">Father: {state.fatherName.trim()}</p>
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
                <span className="text-muted-foreground">
                  {" "}
                  · WhatsApp: {labelOf(WHATSAPP_MODES, state.whatsappMode).toLowerCase()}
                  {state.whatsappMode === "different" ? ` (${state.whatsappNumber})` : ""}
                </span>
              </Row>
              {state.email.trim() !== "" ? <Row label="Email">{state.email.trim()}</Row> : null}
              {state.districtCode !== "" ? (
                <Row label="Location">
                  {[
                    state.tehsil.trim(),
                    getDistrict(state.districtCode)?.name,
                    getProvince(state.provinceCode)?.name,
                  ]
                    .filter((part): part is string => part !== undefined && part !== "")
                    .join(", ")}
                </Row>
              ) : null}
              {state.address.trim() !== "" ? <Row label="Address">{state.address.trim()}</Row> : null}
              {state.referralName.trim() !== "" ? (
                <Row label="Referred by">
                  {state.referralName.trim()}
                  {state.referralPhone.trim() !== "" ? (
                    <span className="text-muted-foreground">
                      {" "}
                      · <span className="font-mono tabular-nums">{formatPhone(state.referralPhone)}</span>
                    </span>
                  ) : null}
                </Row>
              ) : null}
            </>
          )}
          </dl>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Admission</h3>
          <dl className="divide-y divide-border rounded-lg border border-border px-4">
          <Row label="Programme">{programme?.fullName}</Row>
          {faceToFace ? <Row label="Campus">{getCampus(state.campusCode)?.name}</Row> : null}
          <Row label="Starting session">{formatSession(state.startSession)}</Row>
          <Row label={termsOf(state) === 1 ? "Years" : "Semesters"}>
            {termCountOf(state)}
            <span className="mt-0.5 block text-muted-foreground">
              {feeScopeNote(state)}
            </span>
          </Row>
          <Row label="Status">
            <StatusBadge status={state.status} />
            <span className="mt-1 block text-muted-foreground">
              {ADMISSION_STATUSES.find((item) => item.value === state.status)?.help}
            </span>
          </Row>
          </dl>
        </section>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <PhoneList label={`Fees for each ${termWord(termsOf(state), 1)}`} until="lg">
          {preview.semesters.map((semester, index) => (
            <PhoneRow
              key={index}
              title={
                <>
                  {termTitle(termsOf(state))} {index + 1}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{labels[index]}</span>
                </>
              }
              end={<span className="font-medium">{formatRupees(semester.studentFee - semester.discount)}</span>}
              meta={
                <>
                  Fee {formatRupees(semester.studentFee)}
                  {semester.discount > 0 ? ` · Discount −${formatRupees(semester.discount)}` : ""}
                  {owner
                    ? ` · AIOU fee ${semester.aiouFee === null ? "not known" : formatRupees(semester.aiouFee)} · Commission ${semester.commission === null ? "not known" : formatRupees(semester.commission)}`
                    : ""}
                </>
              }
            />
          ))}
        </PhoneList>
        <div className="hidden lg:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} pl-4`}>{termTitle(termsOf(state))}</TableHead>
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
                  {termTitle(termsOf(state))} {index + 1}
                  <span className="ml-2 text-xs text-muted-foreground">{labels[index]}</span>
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
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-border px-4 py-3">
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

      <div className="space-y-4 border-t border-border pt-5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">First payment</h3>
          <p className="text-sm text-muted-foreground">
            Optional. It is recorded right after the enrolment is saved.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (Rs)" htmlFor="firstPaymentAmount" optional error={errors.firstPaymentAmount}>
            <Input
              {...controlProps("firstPaymentAmount", errors.firstPaymentAmount)}
              inputMode="numeric"
 maxLength={8}
              className={MONEY_INPUT}
              placeholder={state.firstPaymentAmount === "" ? "No payment" : undefined}
              value={state.firstPaymentAmount}
              onChange={(event) => onChange({ firstPaymentAmount: event.target.value })}
            />
          </Field>
          <Field label="Date" htmlFor="firstPaymentDate" optional error={errors.firstPaymentDate}>
            <Input
              {...controlProps("firstPaymentDate", errors.firstPaymentDate)}
              type="date"
              max={today}
              value={state.firstPaymentDate}
              onChange={(event) => onChange({ firstPaymentDate: event.target.value })}
            />
          </Field>
          <Field label="Method" htmlFor="firstPaymentMethod" optional>
            <Select
              items={METHOD_ITEMS}
              value={state.firstPaymentMethod}
              onValueChange={(value) => {
                const method = PAYMENT_METHODS.find((item) => item.value === value);
                if (method) onChange({ firstPaymentMethod: method.value });
              }}
            >
              <SelectTrigger id="firstPaymentMethod" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHOD_ITEMS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label="Note"
            htmlFor="firstPaymentNote"
            optional={state.firstPaymentMethod !== "other"}
            error={errors.firstPaymentNote}
          >
            <Input
              {...controlProps("firstPaymentNote", errors.firstPaymentNote)}
              autoComplete="off"
              maxLength={300}
              value={state.firstPaymentNote}
              onChange={(event) => onChange({ firstPaymentNote: event.target.value })}
            />
          </Field>
        </div>
        <Field
          label="Payment screenshot"
          htmlFor="firstPaymentProof"
          optional
          hint="JPG, PNG, WebP or PDF, up to 5 MB. The student's screenshot of the payment."
        >
          <FileDropzone
            id="firstPaymentProof"
            accept={FILE_ACCEPT}
            label="Drop the payment screenshot here"
            hint="Click, drop a file, or paste it — JPG, PNG, WebP or PDF, up to 5 MB"
            fileName={state.firstPaymentProof?.name ?? null}
            onSelect={(file) => onChange({ firstPaymentProof: file })}
            onClear={() => onChange({ firstPaymentProof: null })}
          />
        </Field>
      </div>

      <div className="space-y-4 border-t border-border pt-5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Photo and documents</h3>
          <p className="text-sm text-muted-foreground">
            Optional. Only a photo is added now; other documents can be added on the admission page.
          </p>
        </div>
        <Field
          label="Student photo"
          htmlFor="studentPhoto"
          optional
          hint="A clear photo of the student. JPG, PNG or WebP, up to 5 MB."
        >
          <FileDropzone
            id="studentPhoto"
            accept={PHOTO_ACCEPT}
            label="Drop the student photo here"
            hint="Click, drop a file, or paste it — JPG, PNG or WebP, up to 5 MB"
            fileName={state.studentPhoto?.name ?? null}
            onSelect={(file) => onChange({ studentPhoto: file })}
            onClear={() => onChange({ studentPhoto: null })}
          />
        </Field>
      </div>

      <div className="space-y-4 border-t border-border pt-5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">AIOU logins</h3>
          <p className="text-sm text-muted-foreground">
            Optional. Passwords are stored encrypted; only the owner can see them again.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="LMS username" htmlFor="lmsUsername" optional>
            <Input
              id="lmsUsername"
              autoComplete="off"
              maxLength={80}
              value={state.lmsUsername}
              onChange={(event) => onChange({ lmsUsername: event.target.value })}
            />
          </Field>
          <Field label="LMS password" htmlFor="lmsPassword" optional>
            <Input
              id="lmsPassword"
              type="password"
              autoComplete="new-password"
              maxLength={200}
              value={state.lmsPassword}
              onChange={(event) => onChange({ lmsPassword: event.target.value })}
            />
          </Field>
          <Field label="CMS username" htmlFor="cmsUsername" optional>
            <Input
              id="cmsUsername"
              autoComplete="off"
              maxLength={80}
              value={state.cmsUsername}
              onChange={(event) => onChange({ cmsUsername: event.target.value })}
            />
          </Field>
          <Field label="CMS password" htmlFor="cmsPassword" optional>
            <Input
              id="cmsPassword"
              type="password"
              autoComplete="new-password"
              maxLength={200}
              value={state.cmsPassword}
              onChange={(event) => onChange({ cmsPassword: event.target.value })}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}
