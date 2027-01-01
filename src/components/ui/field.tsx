import { InlineError } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";

/**
 * The red asterisk that marks a field the form cannot be saved without.
 * Screen readers get "(required)"; the mark itself is decorative.
 */
export function RequiredMark() {
  return (
    <>
      <span aria-hidden="true" className="text-danger-700 dark:text-danger-300">
        {" "}
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

/** A label, the control, an optional hint, and the error message when there is one. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional = false,
  required = false,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  error?: string | undefined;
  optional?: boolean;
  /** Shows the required asterisk. Pair it with `aria-required` on the control. */
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <RequiredMark /> : null}
        {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
      </Label>
      {children}
      {error ? (
        <InlineError size="xs" id={`${htmlFor}-error`}>
          {error}
        </InlineError>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The attributes that tie a control to its error message and required state. */
export function controlProps(id: string, error: string | undefined, required = false) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    "aria-required": required ? true : undefined,
  };
}

/** Money and number boxes: right-aligned mono figures at the standard control height. */
export const MONEY_INPUT = "font-mono tabular-nums";
