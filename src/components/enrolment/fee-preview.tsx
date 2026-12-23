import type { TermsPerYear } from "@/data/programmes";
import { termWord } from "@/lib/terms";
import { TriangleAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MONEY_INPUT, controlProps } from "@/components/ui/field";
import type { UserRole } from "@/data/labels";
import { formatRupees } from "@/lib/format";
import type { EnrolmentPreview } from "@/lib/money";

const DISCOUNT_TYPES = [
  { value: "fixed", label: "Fixed (Rs)" },
  { value: "percent", label: "Percent (%)" },
];

/** A figure worked out by the app. It looks different from a box you can type in. */
function Computed({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-sm bg-muted px-3 py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <output className="font-mono text-sm tabular-nums">{value}</output>
    </div>
  );
}

/** One figure for the commission of each semester, or a note when they differ. */
function commissionPerSemester(preview: EnrolmentPreview): string {
  const values = preview.semesters.map((semester) => semester.commission);
  if (values.length === 0 || values.some((value) => value === null)) return "Not known yet";
  const first = values[0];
  return values.every((value) => value === first)
    ? formatRupees(first ?? 0)
    : "Varies";
}

/**
 * The live fee preview. The owner sees commission and can give a discount.
 * For an assistant those parts are not drawn at all.
 */
export function FeePreview({
  role,
  preview,
  semesterCount,
  terms = 2,
  aiouFromSuggestion,
  discountType,
  discountValue,
  discountError,
  onDiscountType,
  onDiscountValue,
}: {
  role: UserRole;
  preview: EnrolmentPreview;
  semesterCount: number;
  terms?: TermsPerYear;
  aiouFromSuggestion: boolean;
  discountType: "" | "fixed" | "percent";
  discountValue: string;
  discountError: string | undefined;
  onDiscountType: (value: "" | "fixed" | "percent") => void;
  onDiscountValue: (value: string) => void;
}) {
  const owner = role === "owner";
  const warn = preview.discountExceedsCommission;

  return (
    <section
      aria-labelledby="fee-preview-heading"
      className={`space-y-3 rounded-lg border bg-card p-4 ${
        warn ? "border-warning-700" : "border-border"
      }`}
    >
      <h3 id="fee-preview-heading" className="text-sm font-semibold">
        Fee preview
      </h3>

      {owner ? (
        <Computed label={`Commission per ${termWord(terms, 1)}`} value={commissionPerSemester(preview)} />
      ) : null}
      <Computed
        label={`Fee for ${semesterCount} ${termWord(terms, semesterCount)}`}
        value={formatRupees(preview.totalFee)}
      />

      {owner ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">Discount</span>
            <span
              className={`font-mono text-sm tabular-nums ${
                preview.discount > 0 ? "text-danger-700 dark:text-danger-300" : ""
              }`}
            >
              {preview.discount > 0 ? `−${formatRupees(preview.discount)}` : formatRupees(0)}
            </span>
          </div>
          <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2">
            <Select
              items={DISCOUNT_TYPES}
              value={discountType === "" ? null : discountType}
              onValueChange={(value) => {
                onDiscountType(value === "fixed" || value === "percent" ? value : "");
              }}
            >
              <SelectTrigger aria-label="Discount type" className="w-full">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {DISCOUNT_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              {...controlProps("discount-value", discountError)}
              aria-label="Discount amount"
              inputMode="numeric"
 maxLength={8}
              placeholder="0"
              value={discountValue}
              onChange={(event) => onDiscountValue(event.target.value)}
              className={MONEY_INPUT}
            />
          </div>
          {discountError ? (
            <p id="discount-value-error" role="alert" className="text-xs text-danger-700 dark:text-danger-300">
              {discountError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
        <span className="text-base font-semibold">Student will pay</span>
        <output className="font-mono text-lg font-semibold tabular-nums">
          {formatRupees(preview.studentWillPay)}
        </output>
      </div>

      {owner ? (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-muted-foreground">Your commission</span>
          {preview.yourCommission === null ? (
            <span className="text-sm text-muted-foreground">Enter the AIOU fee</span>
          ) : (
            <output
              className={`font-mono text-2xl font-semibold tabular-nums ${
                preview.yourCommission < 0
                  ? "text-danger-700 dark:text-danger-300"
                  : "text-success-700 dark:text-success-300"
              }`}
            >
              {formatRupees(preview.yourCommission)}
            </output>
          )}
        </div>
      ) : null}

      {owner && aiouFromSuggestion ? (
        <p className="text-xs text-muted-foreground">
          Some AIOU fees are taken from the last admission. They count as not confirmed until you
          enter them.
        </p>
      ) : null}

      {warn ? (
        <p className="flex items-start gap-2 rounded-sm bg-warning-50 px-3 py-2 text-sm text-warning-800 dark:text-warning-300">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Discount is more than your commission by {formatRupees(preview.discountOverBy)}. You can
            still save.
          </span>
        </p>
      ) : null}
    </section>
  );
}
