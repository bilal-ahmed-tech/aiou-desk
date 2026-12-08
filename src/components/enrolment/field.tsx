import { Label } from "@/components/ui/label";

/** A label, the control, an optional hint, and the error message when there is one. */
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
        {optional ? <span className="font-normal text-neutral-600">(optional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-neutral-600">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The attributes that tie a control to its error message. */
export function controlProps(id: string, error: string | undefined) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

/** A number the person types, such as a fee. These boxes are taller and use the number font. */
export const MONEY_INPUT = "h-10 text-right font-mono tabular-nums";
