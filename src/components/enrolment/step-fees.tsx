import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FeePreview } from "@/components/enrolment/fee-preview";
import { MONEY_INPUT, controlProps } from "@/components/ui/field";
import type { UserRole } from "@/data/labels";
import { termTitle, termWord } from "@/lib/terms";
import { getProgramme } from "@/data/programmes";
import {
  billedCount,
  feeScopeOptions,
  termCountOf,
  termsOf,
  previewFor,
  semesterLabels,
  suggestionFor,
  type Errors,
  type FeeScope,
  type FormState,
  type SuggestedFee,
} from "@/lib/enrolment";
import { formatRupees } from "@/lib/format";
import { formatSession } from "@/lib/sessions";

/** Step 3: the fee for each semester, with the live preview beside it. */
export function StepFees({
  state,
  errors,
  role,
  suggestions,
  suggestionsFailed,
  onChange,
  onScope,
}: {
  state: FormState;
  errors: Errors;
  role: UserRole;
  suggestions: readonly SuggestedFee[];
  suggestionsFailed: boolean;
  onChange: (patch: Partial<FormState>) => void;
  onScope: (scope: FeeScope) => void;
}) {
  const owner = role === "owner";
  const total = termCountOf(state) ?? 0;
  const terms = termsOf(state);
  const period = termTitle(terms);
  const count = billedCount(total, state.feeScope, terms);
  const scopes = feeScopeOptions(total, terms);
  const labels = semesterLabels(state);
  const { preview, aiouFromSuggestion } = previewFor(state, role, suggestions);
  const programmeName = getProgramme(state.programmeCode)?.fullName ?? "this programme";
  const latest = suggestions[suggestions.length - 1];

  function setFee(key: "studentFees" | "aiouFees", index: number, value: string) {
    const next = Array.from({ length: count }, (_, position) => state[key][position] ?? "");
    next[index] = value;
    onChange({ [key]: next });
  }

  function fillFromFirst(key: "studentFees" | "aiouFees") {
    const first = state[key][0] ?? "";
    onChange({ [key]: Array.from({ length: count }, () => first) });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Fees</h2>
        <p className="text-sm text-muted-foreground">
          {total > count
            ? `Enter the fee for ${count === 1 ? `the first ${termWord(terms, 1)} of ${total}` : `the first ${count} of ${total} ${termWord(terms, total)}`}. The dashboard reminds you when the next fee is pending, and you add it then.`
            : `Enter the fee for every ${termWord(terms, 1)} of this programme.`}
        </p>
      </div>

      {scopes.length > 1 ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">How much is the student paying for?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {scopes.map((option) => {
              const checked = option.count === count;
              return (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                    checked ? "border-primary bg-accent" : "border-border bg-card"
                  }`}
                >
                  <input
                    type="radio"
                    name="feeScope"
                    value={option.value}
                    checked={checked}
                    onChange={() => onScope(option.value)}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                  />
                  <span>
                    <span className="block font-medium">{option.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {option.count} {termWord(terms, option.count)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Choose more when the student pays for more than one year at once. The AIOU commission for
            these {termWord(terms, 2)} is counted in the month they are added.
          </p>
        </fieldset>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {suggestionsFailed
              ? "The fees of the last admission could not be loaded. Enter the fees by hand."
              : latest
                ? `Student fees are filled in from the last admission for ${programmeName} (${formatSession(latest.fromSession)}). Change them if the fee has changed.`
                : `There is no earlier admission for ${programmeName}, so enter the fees.`}
          </p>

          <div className="space-y-2">
            <div
              className={`hidden items-end gap-3 text-xs font-medium text-muted-foreground sm:grid ${
                owner
                    ? "sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)]"
                    : "sm:grid-cols-[6rem_minmax(0,1fr)]"
              }`}
            >
              <span>{period}</span>
              <span>
                Student fee{" "}
                <span className="whitespace-nowrap">
                  (Rs)
                  <span className="text-danger-600 dark:text-danger-400" aria-hidden="true">
                    {" "}
                    *
                  </span>
                </span>
              </span>
              {owner ? <span>AIOU fee (Rs)</span> : null}
            </div>

            {Array.from({ length: count }, (_, index) => {
              const studentError = errors[`studentFee${index}`];
              const aiouError = errors[`aiouFee${index}`];
              const suggestedAiou = suggestionFor(suggestions, index + 1)?.aiouFee ?? null;
              return (
                <div
                  key={index}
                  className={`grid items-start gap-2 border-b border-border pb-3 last:border-0 last:pb-0 sm:gap-3 sm:border-0 sm:pb-0 ${
                    owner
                    ? "grid-cols-2 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)]"
                    : "grid-cols-1 sm:grid-cols-[6rem_minmax(0,1fr)]"
                  }`}
                >
                  <div className={`sm:pt-2.5 ${owner ? "col-span-2 sm:col-span-1" : ""}`}>
                    <p className="text-sm font-medium">{period} {index + 1}</p>
                    <p className="text-xs text-muted-foreground">{labels[index]}</p>
                  </div>
                  <div className="space-y-1">
                    <span aria-hidden="true" className="block text-xs text-muted-foreground sm:hidden">
                      Student fee (Rs)
                    </span>
                    <Input
                      {...controlProps(`studentFee${index}`, studentError, true)}
                      aria-label={`Student fee, ${period.toLowerCase()} ${index + 1}`}
                      inputMode="numeric"
 maxLength={8}
                      className={MONEY_INPUT}
                      value={state.studentFees[index] ?? ""}
                      onChange={(event) => setFee("studentFees", index, event.target.value)}
                    />
                    {studentError ? (
                      <p id={`studentFee${index}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
                        {studentError}
                      </p>
                    ) : null}
                  </div>
                  {owner ? (
                    <div className="space-y-1">
                      <span aria-hidden="true" className="block text-xs text-muted-foreground sm:hidden">
                        AIOU fee (Rs)
                      </span>
                      <Input
                        {...controlProps(`aiouFee${index}`, aiouError)}
                        aria-label={`AIOU fee, ${period.toLowerCase()} ${index + 1}`}
                        inputMode="numeric"
 maxLength={8}
                        className={MONEY_INPUT}
                        placeholder={suggestedAiou === null ? "" : formatRupees(suggestedAiou).replace("Rs ", "")}
                        value={state.aiouFees[index] ?? ""}
                        onChange={(event) => setFee("aiouFees", index, event.target.value)}
                      />
                      {aiouError ? (
                        <p id={`aiouFee${index}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
                          {aiouError}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {count > 1 ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" className="h-auto min-h-7 max-w-full whitespace-normal py-1 text-left" onClick={() => fillFromFirst("studentFees")}>
                Use {period.toLowerCase()} 1 student fee for all
              </Button>
              {owner ? (
                <Button type="button" variant="outline" size="sm" className="h-auto min-h-7 max-w-full whitespace-normal py-1 text-left" onClick={() => fillFromFirst("aiouFees")}>
                  Use {period.toLowerCase()} 1 AIOU fee for all
                </Button>
              ) : null}
            </div>
          ) : null}

          {owner ? (
            <p className="text-sm text-muted-foreground">
              Leave the AIOU fee empty to copy it from the last admission. It stays marked as not
              confirmed until you enter it yourself.
            </p>
          ) : null}
          {errors.aiouFees ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {errors.aiouFees}
            </p>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <FeePreview
            role={role}
            preview={preview}
            semesterCount={count}
            terms={terms}
            aiouFromSuggestion={aiouFromSuggestion}
            discountType={state.discountType}
            discountValue={state.discountValue}
            discountError={errors.discount}
            onDiscountType={(discountType) => onChange({ discountType })}
            onDiscountValue={(discountValue) => onChange({ discountValue })}
          />
        </div>
      </div>
    </div>
  );
}
