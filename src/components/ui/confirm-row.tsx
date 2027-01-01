import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The small "are you sure?" line that replaces a delete button: the question, a red confirm button and a quiet
 * way out. It is announced when it appears. Show any error next to it as `children`.
 */
export function ConfirmRow({
  message,
  confirmLabel,
  cancelLabel = "Keep it",
  onConfirm,
  onCancel,
  pending = false,
  boxed = false,
  children,
}: {
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  pending?: boolean;
  /** Draw it as a soft grey box, for a row inside a list. */
  boxed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div role="alert" className={cn("flex flex-wrap items-center gap-2", boxed && "rounded-md bg-muted px-3 py-2")}>
      <span className="text-xs text-foreground">{message}</span>
      <Button variant="destructive" size="sm" onClick={onConfirm} pending={pending}>
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="sm" onClick={onCancel}>
        {cancelLabel}
      </Button>
      {children}
    </div>
  );
}
