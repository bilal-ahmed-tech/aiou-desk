import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
import { ADMISSION_STATUSES } from "@/data/labels";
import {
  PROGRAMME_GROUPS,
  defaultSemesters,
  termsPerYearFor,
  getProgramme,
  programmesInGroup,
} from "@/data/programmes";
import { campusOptions, deliveryOf, type Errors, type FormState, type NewAdmissionStatus } from "@/lib/enrolment";
import type { Session } from "@/lib/sessions";
import { SectionHeading } from "@/components/section-heading";

const GROUP_ITEMS = PROGRAMME_GROUPS.map((group) => ({ value: group.code, label: group.label }));
const NEW_STATUSES = ADMISSION_STATUSES.filter(
  (status): status is Extract<(typeof ADMISSION_STATUSES)[number], { value: NewAdmissionStatus }> =>
    status.value !== "cancelled",
);

/** Step 2: which programme, where, from which session, and for how many semesters. */
export function StepProgramme({
  state,
  errors,
  sessions,
  currentSession,
  onChange,
  onProgramme,
  onSession,
}: {
  state: FormState;
  errors: Errors;
  sessions: readonly Session[];
  currentSession: string;
  onChange: (patch: Partial<FormState>) => void;
  /** Picking a programme resets what depends on it, so the wizard does it. */
  onProgramme: (programmeCode: string) => void;
  onSession: (sessionCode: string) => void;
}) {
  const programme = getProgramme(state.programmeCode);
  const programmes = state.groupCode === "" ? [] : programmesInGroup(state.groupCode).filter((item) => item.retired !== true);
  const programmeItems = programmes.map((item) => ({ value: item.code, label: item.name }));
  const sessionItems = sessions.map((session) => ({ value: session.code, label: session.label }));
  const faceToFace = programme !== undefined && deliveryOf(programme) === "face_to_face";
  const campuses = programme === undefined ? [] : campusOptions(programme);
  const campusItems = campuses.map((campus) => ({ value: campus.code, label: campus.name }));
  const printedSemesters = programme === undefined ? null : defaultSemesters(programme);
  const status = NEW_STATUSES.find((item) => item.value === state.status);

  return (
    <div className="space-y-5">
      <SectionHeading>Programme</SectionHeading>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Programme group" htmlFor="groupCode" className="sm:col-span-2" required>
          <Select
            items={GROUP_ITEMS}
            value={state.groupCode === "" ? null : state.groupCode}
            onValueChange={(value) => {
              if (value === null || value === state.groupCode) return;
              onChange({ groupCode: value });
              onProgramme("");
            }}
          >
            <SelectTrigger id="groupCode" className="w-full">
              <SelectValue placeholder="Choose a group" />
            </SelectTrigger>
            <SelectContent>
              {(["odl", "face_to_face"] as const).map((mode) => (
                <SelectGroup key={mode}>
                  <SelectLabel>{mode === "odl" ? "Distance learning" : "Face to face"}</SelectLabel>
                  {PROGRAMME_GROUPS.filter((group) => group.mode === mode).map((group) => (
                    <SelectItem key={group.code} value={group.code}>
                      {group.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Programme"
          htmlFor="programmeCode"
          error={errors.programmeCode}
          className="sm:col-span-2"
          required
        >
          <Select
            items={programmeItems}
            value={state.programmeCode === "" ? null : state.programmeCode}
            disabled={state.groupCode === ""}
            onValueChange={(value) => {
              if (value !== null) onProgramme(value);
            }}
          >
            <SelectTrigger
              {...controlProps("programmeCode", errors.programmeCode, true)}
              className="w-full"
            >
              <SelectValue
                placeholder={state.groupCode === "" ? "Choose a group first" : "Choose a programme"}
              />
            </SelectTrigger>
            <SelectContent>
              {programmes.map((item) => (
                <SelectItem key={item.code} value={item.code}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {faceToFace ? (
          <Field
            label="Campus"
            htmlFor="campusCode"
            error={errors.campusCode}
            hint={
              campuses.length === 1 ? undefined : "Only campuses that offer this programme are listed."
            }
            className="sm:col-span-2"
            required
          >
            <Select
              items={campusItems}
              value={state.campusCode === "" ? null : state.campusCode}
              onValueChange={(value) => onChange({ campusCode: value ?? "" })}
            >
              <SelectTrigger {...controlProps("campusCode", errors.campusCode, true)} className="w-full">
                <SelectValue placeholder="Choose a campus" />
              </SelectTrigger>
              <SelectContent>
                {campuses.map((campus) => (
                  <SelectItem key={campus.code} value={campus.code}>
                    {campus.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}

        <Field label="Starting session" htmlFor="startSession" error={errors.startSession} required>
          <Select
            items={sessionItems}
            value={state.startSession}
            onValueChange={(value) => {
              if (value !== null) onSession(value);
            }}
          >
            <SelectTrigger {...controlProps("startSession", errors.startSession, true)} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sessions.map((session) => (
                <SelectItem key={session.code} value={session.code}>
                  {session.label}
                  {session.code === currentSession ? " (now)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {termsPerYearFor(state.programmeCode) === 1 ? (
          <div className="space-y-1 text-sm">
            <p className="font-medium">Length</p>
            <p className="text-muted-foreground">
              Two years. Matric and FSc have one fee a year, so fees are entered for Year 1 and Year 2.
            </p>
          </div>
        ) : (
          <Field
            label="Number of semesters"
            htmlFor="semesterCount"
            error={errors.semesterCount}
            hint={
              programme === undefined
                ? undefined
                : printedSemesters === null
                  ? "AIOU's advertisement does not print the length of this programme. Enter it."
                  : `The advertisement gives ${printedSemesters}. Change it if the student takes fewer or more.`
            }
            required
          >
            <Input
              {...controlProps("semesterCount", errors.semesterCount, true)}
              inputMode="numeric"
   maxLength={2}
              className={MONEY_INPUT}
              value={state.semesterCount}
              onChange={(event) => onChange({ semesterCount: event.target.value })}
            />
          </Field>
        )}

        <Field
          label="Status"
          htmlFor="status"
          hint={status?.help}
          className="sm:col-span-2"
          required
        >
          <Select
            items={NEW_STATUSES}
            value={state.status}
            onValueChange={(value) => {
              const next = NEW_STATUSES.find((item) => item.value === value);
              if (next) onChange({ status: next.value, statusTouched: true });
            }}
          >
            <SelectTrigger id="status" className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NEW_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </div>
  );
}
