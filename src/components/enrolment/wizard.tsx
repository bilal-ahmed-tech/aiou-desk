"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { StepFees } from "@/components/enrolment/step-fees";
import { StepProgramme } from "@/components/enrolment/step-programme";
import { StepReview } from "@/components/enrolment/step-review";
import { StepStudent } from "@/components/enrolment/step-student";
import { Stepper } from "@/components/enrolment/stepper";
import type { UserRole } from "@/data/labels";
import { defaultSemesters, getProgramme } from "@/data/programmes";
import {
  campusOptions,
  deliveryOf,
  initialState,
  firstYearCount,
  parseSemesterCount,
  suggestionFor,
  toInput,
  validateFees,
  validateProgramme,
  validateStudent,
  type EnrolledSummary,
  type Errors,
  type ExistingStudent,
  type FormState,
  type SuggestedFee,
} from "@/lib/enrolment";
import { sessionRank, type Session } from "@/lib/sessions";
import { enrolStudent, findStudentByCnic, getFeeSuggestions } from "@/app/(app)/enrolments/new/actions";

interface Suggestions {
  programmeCode: string;
  rows: SuggestedFee[];
  failed: boolean;
}

/** The four-step enrolment form. Nothing is saved until the last step. */
export function EnrolmentWizard({
  role,
  sessions,
  currentSession,
}: {
  role: UserRole;
  sessions: readonly Session[];
  currentSession: string;
}) {
  const [state, setState] = useState<FormState>(() => initialState(currentSession));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [duplicate, setDuplicate] = useState<ExistingStudent | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [saved, setSaved] = useState<EnrolledSummary | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update(patch: Partial<FormState>) {
    setState((current) => ({ ...current, ...patch }));
    setErrors({});
    setSubmitError(null);
  }

  function reset() {
    setState(initialState(currentSession));
    setStep(0);
    setErrors({});
    setDuplicate(null);
    setSuggestions(null);
    setSaved(null);
    setSubmitError(null);
  }

  function chooseProgramme(code: string) {
    const programme = getProgramme(code);
    const semesters = programme === undefined ? null : defaultSemesters(programme);
    const campuses =
      programme !== undefined && deliveryOf(programme) === "face_to_face" ? campusOptions(programme) : [];
    update({
      programmeCode: code,
      campusCode: campuses.length === 1 ? (campuses[0]?.code ?? "") : "",
      semesterCount: semesters === null ? "" : String(semesters),
      studentFees: [],
      aiouFees: [],
    });
  }

  function chooseSession(code: string) {
    // A session that has not started yet means an advance admission, unless the person chose.
    const patch: Partial<FormState> = { startSession: code };
    if (!state.statusTouched) {
      patch.status = sessionRank(code) > sessionRank(currentSession) ? "advance" : "in_process";
    }
    update(patch);
  }

  /** Sizes the fee boxes to the number of semesters and fills empty student fees from the suggestions. */
  function fillFees(rows: readonly SuggestedFee[]) {
    const count = firstYearCount(parseSemesterCount(state.semesterCount) ?? 0);
    setState((current) => ({
      ...current,
      studentFees: Array.from({ length: count }, (_, index) => {
        const typed = current.studentFees[index] ?? "";
        if (typed !== "") return typed;
        const suggested = suggestionFor(rows, index + 1)?.studentFee;
        return suggested === undefined ? "" : String(suggested);
      }),
      aiouFees: Array.from({ length: count }, (_, index) => current.aiouFees[index] ?? ""),
    }));
  }

  function goTo(next: number, found: Errors) {
    setErrors(found);
    if (Object.keys(found).length === 0) setStep(next);
  }

  function next() {
    setSubmitError(null);

    if (step === 0) {
      const found = validateStudent(state);
      setErrors(found);
      if (Object.keys(found).length > 0) return;
      if (state.studentKind === "existing") return setStep(1);
      startTransition(async () => {
        const result = await findStudentByCnic(state.cnic);
        if (result.ok && result.data !== null) {
          setDuplicate(result.data);
          return;
        }
        setDuplicate(null);
        setStep(1);
      });
      return;
    }

    if (step === 1) {
      const found = validateProgramme(state);
      setErrors(found);
      if (Object.keys(found).length > 0) return;

      if (suggestions?.programmeCode === state.programmeCode) {
        fillFees(suggestions.rows);
        return setStep(2);
      }
      startTransition(async () => {
        const result = await getFeeSuggestions(state.programmeCode);
        const rows = result.ok ? result.data : [];
        setSuggestions({ programmeCode: state.programmeCode, rows, failed: !result.ok });
        fillFees(rows);
        setStep(2);
      });
      return;
    }

    if (step === 2) return goTo(3, validateFees(state, role));

    startTransition(async () => {
      const result = await enrolStudent(toInput(state, role));
      if (result.ok) setSaved(result.data);
      else setSubmitError(result.error);
    });
  }

  if (saved) {
    return (
      <div className="max-w-xl space-y-4 rounded-lg border border-neutral-200 bg-card p-6">
        <h2 className="text-base font-semibold">Enrolment saved</h2>
        <p className="text-sm text-neutral-600">
          {saved.studentName === "" ? "The student" : saved.studentName} is enrolled in{" "}
          {saved.programmeName}, starting {saved.sessionLabel}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={reset}>
            Enrol another student
          </Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Back to the dashboard
          </Link>
        </div>
      </div>
    );
  }

  const suggestionRows = suggestions?.rows ?? [];

  return (
    <div className="space-y-5">
      <Stepper current={step} />

      <div className="rounded-lg border border-neutral-200 bg-card p-4 sm:p-6">
        {step === 0 ? (
          <StepStudent
            state={state}
            errors={errors}
            duplicate={duplicate}
            onChange={update}
            onUseExisting={(student) => {
              setDuplicate(null);
              update({ studentKind: "existing", existing: student });
            }}
            onEditCnic={() => setDuplicate(null)}
            onChooseAnother={() => update({ studentKind: "new", existing: null })}
          />
        ) : null}
        {step === 1 ? (
          <StepProgramme
            state={state}
            errors={errors}
            sessions={sessions}
            currentSession={currentSession}
            onChange={update}
            onProgramme={chooseProgramme}
            onSession={chooseSession}
          />
        ) : null}
        {step === 2 ? (
          <StepFees
            state={state}
            errors={errors}
            role={role}
            suggestions={suggestionRows}
            suggestionsFailed={suggestions?.failed ?? false}
            onChange={update}
          />
        ) : null}
        {step === 3 ? (
          <StepReview state={state} role={role} suggestions={suggestionRows} onChange={update} />
        ) : null}
      </div>

      {submitError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700 dark:text-danger-300"
        >
          {submitError}
        </p>
      ) : null}

      {Object.keys(errors).length > 0 ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          Fix the fields marked above to continue.
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={pending}
            onClick={() => {
              setErrors({});
              setSubmitError(null);
              setStep(step - 1);
            }}
          >
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
        ) : (
          <span />
        )}
        <Button type="button" size="lg" disabled={pending} onClick={next}>
          {step === 3 ? (pending ? "Saving…" : "Save enrolment") : "Next"}
          {step === 3 ? null : <ArrowRight aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}
