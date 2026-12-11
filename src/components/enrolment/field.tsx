import { Label } from "@/components/ui/label";

/**
 * A label, the control, an optional hint, and the error message when there is one.
 * Fields are required by default and show a red asterisk; pass `optional` for the
 * fields a person may leave empty.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional = false,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  error?: string | undefined;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={htmlFor}>
        {label}
        {optional ? (
          <span className="font-normal text-muted-foreground">(optional)</span>
        ) : (
          <span className="text-danger-600 dark:text-danger-400" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The attributes that tie a control to its error message and mark it required. */
export function controlProps(id: string, error: string | undefined, required = false) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    "aria-required": required ? (true as const) : undefined,
  };
}

/** A number the person types, such as a fee. These boxes are taller and use the number font. */
export const MONEY_INPUT = "text-right font-mono tabular-nums";
