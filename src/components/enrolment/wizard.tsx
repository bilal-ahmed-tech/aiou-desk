"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleCheck, LoaderCircle, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { DraftStatusBar } from "@/components/enrolment/draft-status";
import { useEnrolmentDraft } from "@/components/enrolment/use-enrolment-draft";
import { StepFees } from "@/components/enrolment/step-fees";
import { StepProgramme } from "@/components/enrolment/step-programme";
import { StepReview } from "@/components/enrolment/step-review";
import { StepStudent } from "@/components/enrolment/step-student";
import { Stepper } from "@/components/enrolment/stepper";
import { ADMISSION_STATUSES, labelOf, type UserRole } from "@/data/labels";
import { defaultSemesters, getProgramme, termsPerYearFor } from "@/data/programmes";
import {
  campusOptions,
  deliveryOf,
  filledEducation,
  hasExtras,
  initialState,
  billedCount,
  termCountOf,
  termsOf,
  suggestionFor,
  toInput,
  validateExtras,
  validateFees,
  validateProgramme,
  validateStudent,
  type EnrolledSummary,
  type Errors,
  type ExistingStudent,
  type FeeScope,
  type FormState,
  type SuggestedFee,
} from "@/lib/enrolment";
import { sessionRank, type Session } from "@/lib/sessions";
import { activeInProgramme, type StudentAdmissionSummary } from "@/lib/student-admissions";
import { fromDraftData, type LoadedDraft } from "@/lib/drafts";
import {
  enrolStudent,
  findStudentByCnic,
  getFeeSuggestions,
  loadStudentHistory,
  saveEnrolmentExtras,
} from "@/app/(app)/enrolments/new/actions";

interface Suggestions {
  programmeCode: string;
  rows: SuggestedFee[];
  failed: boolean;
}

/** The extras from the review step, as the form data saveEnrolmentExtras expects. */
function extrasFormData(saved: EnrolledSummary, state: FormState): FormData {
  const data = new FormData();
  data.set("admissionId", saved.admissionId);
  data.set("studentId", saved.studentId);
  data.set("amount", state.firstPaymentAmount.trim());
  data.set("paidOn", state.firstPaymentDate);
  data.set("method", state.firstPaymentMethod);
  data.set("note", state.firstPaymentNote.trim());
  data.set("lmsUsername", state.lmsUsername.trim());
  data.set("lmsPassword", state.lmsPassword);
  data.set("cmsUsername", state.cmsUsername.trim());
  data.set("cmsPassword", state.cmsPassword);
  if (state.firstPaymentProof) data.set("proof", state.firstPaymentProof);
  if (state.studentPhoto) data.set("photo", state.studentPhoto);
  const degrees = filledEducation(state);
  data.set(
    "education",
    JSON.stringify(
      degrees.map(({ certificate: _certificate, ...fields }) => fields),
    ),
  );
  for (const degree of degrees) {
    if (degree.certificate) data.set(`educationCert_${degree.key}`, degree.certificate);
  }
  return data;
}

/** The four-step enrolment form. Nothing is saved until the last step. */
export function EnrolmentWizard({
  role,
  sessions,
  currentSession,
  today,
  preselected = null,
  initialHistory = [],
  draft = null,
}: {
  role: UserRole;
  sessions: readonly Session[];
  currentSession: string;
  /** "2026-12-09" in Pakistan time, worked out on the server. */
  today: string;
  /** A saved student chosen before the form opened (a new programme for them). */
  preselected?: ExistingStudent | null;
  initialHistory?: readonly StudentAdmissionSummary[];
  /** A saved draft to continue. The form starts from it, on the step it was left on. */
  draft?: LoadedDraft | null;
}) {
  // The untouched form. A new programme for a saved student starts with that student chosen.
  const blank = useMemo<FormState>(
    () =>
      preselected
        ? { ...initialState(currentSession, today), studentKind: "existing", existing: preselected }
        : initialState(currentSession, today),
    [preselected, currentSession, today],
  );
  const [state, setState] = useState<FormState>(() => (draft ? fromDraftData(draft.data, blank) : blank));
  const [history, setHistory] = useState<readonly StudentAdmissionSummary[]>(initialHistory);
  const [step, setStep] = useState(() => (draft ? Math.min(Math.max(draft.step, 0), 3) : 0));
  const [errors, setErrors] = useState<Errors>({});
  const [duplicate, setDuplicate] = useState<ExistingStudent | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [saved, setSaved] = useState<EnrolledSummary | null>(null);
  const [extrasWarnings, setExtrasWarnings] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const restore = useCallback((next: FormState, nextStep: number) => {
    setState(next);
    setStep(Math.min(Math.max(nextStep, 0), 3));
  }, []);
  const drafts = useEnrolmentDraft({
    state,
    step,
    blank,
    initial: draft ? { id: draft.id, version: draft.version } : null,
    restore,
  });

  // Continuing a draft on the fees or review step needs the fee suggestions the earlier step would have fetched.
  const resumedProgramme = draft && draft.step >= 2 ? state.programmeCode : "";
  useEffect(() => {
    if (resumedProgramme === "") return;
    let cancelled = false;
    void getFeeSuggestions(resumedProgramme).then((result) => {
      if (cancelled) return;
      setSuggestions({ programmeCode: resumedProgramme, rows: result.ok ? result.data : [], failed: !result.ok });
    });
    return () => {
      cancelled = true;
    };
  }, [resumedProgramme]);

  function update(patch: Partial<FormState>) {
    setState((current) => ({ ...current, ...patch }));
    setErrors({});
    setSubmitError(null);
  }

  function reset() {
    drafts.restart();
    setState(blank);
    setStep(0);
    setErrors({});
    setDuplicate(null);
    setSuggestions(null);
    setSaved(null);
    setExtrasWarnings([]);
    setSubmitError(null);
  }

  function chooseProgramme(code: string) {
    const programme = getProgramme(code);
    const semesters = termsPerYearFor(code) === 1 ? 2 : programme === undefined ? null : defaultSemesters(programme);
    const campuses =
      programme !== undefined && deliveryOf(programme) === "face_to_face" ? campusOptions(programme) : [];
    update({
      programmeCode: code,
      campusCode: campuses.length === 1 ? (campuses[0]?.code ?? "") : "",
      semesterCount: semesters === null ? "" : String(semesters),
      feeScope: "year",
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
    const count = billedCount(termCountOf(state) ?? 0, state.feeScope, termsOf(state));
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

  /** Changes how many semesters get a fee, keeping what was typed and filling new rows from the suggestions. */
  function chooseScope(scope: FeeScope) {
    const count = billedCount(termCountOf(state) ?? 0, scope, termsOf(state));
    const rows = suggestions?.programmeCode === state.programmeCode ? suggestions.rows : [];
    setErrors({});
    setState((current) => ({
      ...current,
      feeScope: scope,
      studentFees: Array.from({ length: Math.max(count, current.studentFees.length) }, (_, index) => {
        const typed = current.studentFees[index] ?? "";
        if (typed !== "" || index >= count) return typed;
        const suggested = suggestionFor(rows, index + 1)?.studentFee;
        return suggested === undefined ? "" : String(suggested);
      }),
      aiouFees: Array.from({ length: Math.max(count, current.aiouFees.length) }, (_, index) => current.aiouFees[index] ?? ""),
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

    const found = validateExtras(state, today);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    startTransition(async () => {
      const result = await enrolStudent(toInput(state, role));
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      setSaved(result.data);
      // The enrolment is real now, so the draft is deleted from the server.
      void drafts.finish();
      // The enrolment is saved. Extras are tried one by one; failures warn, never undo.
      if (hasExtras(state)) {
        const extras = await saveEnrolmentExtras(extrasFormData(result.data, state));
        if (extras.ok) {
          if (extras.data.warnings.length > 0) setExtrasWarnings(extras.data.warnings);
        } else {
          setExtrasWarnings([extras.error]);
        }
      }
    });
  }

  if (saved) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="max-w-xl space-y-5 rounded-xl border border-border bg-card p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-700 text-white">
            <CircleCheck className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight">Enrolment saved</h2>
            <p className="text-sm text-muted-foreground">
              {saved.studentName === "" ? "The student" : saved.studentName} is enrolled in{" "}
              {saved.programmeName}, starting {saved.sessionLabel}.
            </p>
          </div>
        </div>
        {extrasWarnings.length > 0 ? (
          <div
            role="alert"
            className="space-y-1 rounded-lg border border-warning-700 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:text-warning-300"
          >
            <p className="font-medium">The enrolment is saved, but some extras were not:</p>
            <ul className="list-disc pl-5">
              {extrasWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            render={<Link href={`/students/${saved.studentId}`} />}
            nativeButton={false}
          >
            View student
          </Button>
          <Button
            type="button"
            variant="outline"
            render={<Link href={`/admissions/${saved.admissionId}/voucher`} />}
            nativeButton={false}
          >
            <Printer aria-hidden="true" />
            Print voucher
          </Button>
          <Button type="button" variant="outline" onClick={reset}>
            Enrol another student
          </Button>
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Back to the dashboard
          </Link>
        </div>
      </div>
    );
  }

  const suggestionRows = suggestions?.rows ?? [];
  const repeats = activeInProgramme(history, state.programmeCode);

  return (
    <div className="space-y-5">
      <DraftStatusBar
        status={drafts.status}
        hasDraft={drafts.draftId !== null}
        onLoadNewer={drafts.loadNewer}
        onKeepMine={drafts.keepMine}
        onDelete={async () => {
          await drafts.discard();
          setHistory(preselected ? initialHistory : []);
          setState(blank);
          setStep(0);
          setErrors({});
          setDuplicate(null);
          setSuggestions(null);
          setSubmitError(null);
        }}
      />
      <Stepper current={step} />

      <div
        key={step}
        aria-live="polite"
        className="animate-in fade-in-0 slide-in-from-bottom-1 rounded-xl border border-border bg-card p-4 duration-200 sm:p-6"
      >
        {step === 0 ? (
          <StepStudent
            state={state}
            errors={errors}
            duplicate={duplicate}
            onChange={update}
            history={history}
            onUseExisting={(student) => {
              setDuplicate(null);
              update({ studentKind: "existing", existing: student });
              startTransition(async () => {
                const found = await loadStudentHistory(student.id);
                setHistory(found.ok ? found.data : []);
              });
            }}
            onEditCnic={() => setDuplicate(null)}
            onChooseAnother={() => {
              setHistory([]);
              update({ studentKind: "new", existing: null });
            }}
          />
        ) : null}
        {step === 1 && repeats.length > 0 ? (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-warning-700 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:text-warning-300"
          >
            {state.existing?.fullName ?? "This student"} already has an admission in this programme (
            {repeats.map((a) => labelOf(ADMISSION_STATUSES, a.status).toLowerCase()).join(", ")}). Go on only if this is
            a second enrolment on purpose, for example a new try after a failed paper.
          </p>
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
            onScope={chooseScope}
          />
        ) : null}
        {step === 3 ? (
          <StepReview
            state={state}
            role={role}
            suggestions={suggestionRows}
            errors={errors}
            today={today}
            onChange={update}
          />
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
          {pending ? (
            <>
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
              {step === 0
                ? "Checking CNIC…"
                : step === 1
                  ? "Loading fees…"
                  : step === 3
                    ? "Saving enrolment…"
                    : "Next"}
            </>
          ) : step === 3 ? (
            "Save enrolment"
          ) : (
            <>
              Next
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
