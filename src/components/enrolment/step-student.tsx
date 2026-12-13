import { EducationEditor } from "@/components/education/education-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field, controlProps } from "@/components/enrolment/field";
import { LocationFields } from "@/components/enrolment/location-fields";
import { WHATSAPP_MODES } from "@/data/labels";
import type { Errors, ExistingStudent, FormState } from "@/lib/enrolment";
import { formatPhone, limitCnic, limitPhone } from "@/lib/identity";

/** Step 1: who is being enrolled. A new student, or one who is already saved. */
export function StepStudent({
  state,
  errors,
  duplicate,
  onChange,
  onUseExisting,
  onEditCnic,
  onChooseAnother,
}: {
  state: FormState;
  errors: Errors;
  /** Set when the CNIC typed already belongs to a saved student. */
  duplicate: ExistingStudent | null;
  onChange: (patch: Partial<FormState>) => void;
  onUseExisting: (student: ExistingStudent) => void;
  onEditCnic: () => void;
  onChooseAnother: () => void;
}) {
  if (state.studentKind === "existing" && state.existing !== null) {
    const student = state.existing;
    return (
      <div className="space-y-4">
        <h2 className="text-base font-semibold">Student</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted px-4 py-3">
          <div>
            <p className="font-medium">{student.fullName}</p>
            <p className="text-sm text-muted-foreground">
              Father: {student.fatherName} · {formatPhone(student.phone)}
            </p>
          </div>
          <Button type="button" variant="outline" onClick={onChooseAnother}>
            Enter a different student
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          This student is already saved. The new admission will be added to their record.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h2 className="text-base font-semibold">Student</h2>

      {duplicate ? (
        <div
          role="alert"
          className="space-y-3 rounded-lg border border-warning-700 bg-warning-50 p-4 text-sm"
        >
          <p className="text-warning-800 dark:text-warning-300">
            This CNIC already belongs to <strong>{duplicate.fullName}</strong>, father{" "}
            {duplicate.fatherName}, {formatPhone(duplicate.phone)}. One student can have more than
            one admission.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => onUseExisting(duplicate)}>
              Enrol this student in a new programme
            </Button>
            <Button type="button" variant="outline" onClick={onEditCnic}>
              Check the CNIC
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
          <Input
            {...controlProps("fullName", errors.fullName, true)}
            autoComplete="off"
            value={state.fullName}
            onChange={(event) => onChange({ fullName: event.target.value })}
          />
        </Field>
        <Field label="Father's name" htmlFor="fatherName" error={errors.fatherName}>
          <Input
            {...controlProps("fatherName", errors.fatherName, true)}
            autoComplete="off"
            value={state.fatherName}
            onChange={(event) => onChange({ fatherName: event.target.value })}
          />
        </Field>
        <Field
          label="CNIC or B-Form"
          htmlFor="cnic"
          hint="13 digits. Dashes are added for you."
          error={errors.cnic}
        >
          <Input
            {...controlProps("cnic", errors.cnic, true)}
            inputMode="numeric"
            maxLength={15}
            autoComplete="off"
            placeholder="00000-0000000-0"
            className="font-mono tabular-nums"
            value={state.cnic}
            onChange={(event) => onChange({ cnic: limitCnic(event.target.value) })}
          />
        </Field>
        <Field label="Phone" htmlFor="phone" error={errors.phone}>
          <Input
            {...controlProps("phone", errors.phone, true)}
            type="tel"
            maxLength={16}
            autoComplete="off"
            placeholder="0300 1234567"
            className="font-mono tabular-nums"
            value={state.phone}
            onChange={(event) => onChange({ phone: limitPhone(event.target.value) })}
          />
        </Field>
        <Field label="WhatsApp" htmlFor="whatsappMode">
          <Select
            items={WHATSAPP_MODES}
            value={state.whatsappMode}
            onValueChange={(value) => {
              const mode = WHATSAPP_MODES.find((item) => item.value === value);
              if (mode) onChange({ whatsappMode: mode.value });
            }}
          >
            <SelectTrigger id="whatsappMode" className="w-full" aria-required="true">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WHATSAPP_MODES.map((mode) => (
                <SelectItem key={mode.value} value={mode.value}>
                  {mode.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {state.whatsappMode === "different" ? (
          <Field label="WhatsApp number" htmlFor="whatsappNumber" error={errors.whatsappNumber}>
            <Input
              {...controlProps("whatsappNumber", errors.whatsappNumber, true)}
              type="tel"
              maxLength={16}
              autoComplete="off"
              className="font-mono tabular-nums"
              value={state.whatsappNumber}
              onChange={(event) => onChange({ whatsappNumber: limitPhone(event.target.value) })}
            />
          </Field>
        ) : null}
        <Field label="Email" htmlFor="email" optional error={errors.email}>
          <Input
            {...controlProps("email", errors.email)}
            type="email"
            autoComplete="off"
            value={state.email}
            onChange={(event) => onChange({ email: event.target.value })}
          />
        </Field>
        <Field label="Referred by" htmlFor="referralName" optional>
          <Input
            {...controlProps("referralName", errors.referralName)}
            autoComplete="off"
            maxLength={120}
            value={state.referralName}
            onChange={(event) => onChange({ referralName: event.target.value })}
          />
        </Field>
        <Field
          label="Referral phone"
          htmlFor="referralPhone"
          optional
          error={errors.referralPhone}
        >
          <Input
            {...controlProps("referralPhone", errors.referralPhone)}
            type="tel"
            autoComplete="off"
            maxLength={30}
            className="font-mono tabular-nums"
            value={state.referralPhone}
            onChange={(event) => onChange({ referralPhone: event.target.value })}
          />
        </Field>
      </div>

      <LocationFields
        value={state}
        errors={errors}
        onChange={onChange}
      />

      <Field label="Address" htmlFor="address" error={errors.address}>
        <Textarea
          {...controlProps("address", errors.address, true)}
          rows={2}
          value={state.address}
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </Field>
      <Field label="Notes about the student" htmlFor="studentNotes" optional>
        <Textarea
          id="studentNotes"
          rows={2}
          value={state.studentNotes}
          onChange={(event) => onChange({ studentNotes: event.target.value })}
        />
      </Field>
      <EducationEditor
        entries={state.education}
        errors={errors}
        onChange={(education) => onChange({ education })}
      />
    </div>
  );
}
