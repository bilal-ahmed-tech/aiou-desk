import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const STEPS = ["Student", "Programme", "Fees", "Review"] as const;

/** Shows where the person is. Done steps show a tick, the current step a ring. */
export function Stepper({ current }: { current: number }) {
  return (
    <nav aria-label="Progress">
      <p className="mb-3 text-sm text-muted-foreground sm:hidden">
        Step {current + 1} of {STEPS.length}: {STEPS[current]}
      </p>
      <ol aria-label="Steps" className="flex items-center">
        {STEPS.map((name, index) => {
          const done = index < current;
          const active = index === current;
          const last = index === STEPS.length - 1;
          return (
            <li
              key={name}
              aria-current={active ? "step" : undefined}
              className={cn("flex items-center", last ? "" : "min-w-0 flex-1")}
            >
              <span className="flex shrink-0 items-center gap-2">
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                    done && "bg-primary text-primary-foreground",
                    active &&
                      "border-2 border-primary bg-background text-primary-text ring-4 ring-primary/15",
                    !done && !active && "border border-border bg-card text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
                  {done ? <span className="sr-only">Done: </span> : null}
                </span>
                <span
                  className={cn(
                    "text-sm whitespace-nowrap max-lg:sr-only",
                    active
                      ? "font-semibold text-foreground"
                      : done
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {name}
                </span>
              </span>
              {last ? null : (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mx-2 h-px min-w-4 flex-1 sm:mx-3",
                    done ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
