import { Check } from "lucide-react";

export const STEPS = ["Student", "Programme", "Fees", "Review"] as const;

/** Shows where the person is. Steps already done show a tick. */
export function Stepper({ current }: { current: number }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 gap-y-2">
      {STEPS.map((name, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={name}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-2"
          >
            <span
              className={`flex size-6 items-center justify-center rounded-sm text-xs font-semibold ${
                done
                  ? "bg-success-700 text-white"
                  : active
                    ? "bg-brand-600 text-white"
                    : "border border-neutral-300 text-neutral-600"
              }`}
            >
              {done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
              {done ? <span className="sr-only">Done: </span> : null}
            </span>
            <span
              className={`text-sm ${
                active ? "font-semibold text-neutral-900" : "text-neutral-600"
              } ${active ? "" : "hidden sm:inline"}`}
            >
              {name}
            </span>
            {index < STEPS.length - 1 ? (
              <span aria-hidden="true" className="hidden h-px w-6 bg-neutral-300 sm:block" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
