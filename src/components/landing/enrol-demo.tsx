"use client";

import { Check } from "lucide-react";
import { DemoFrame } from "@/components/landing/demo-frame";
import { useCycle, useInView } from "@/components/landing/motion";

const STEPS = ["Student", "Programme", "Fees", "Review"] as const;

const BODY: readonly (readonly (readonly [string, string])[])[] = [
  [["Full name", "Ayesha Khan"], ["CNIC", "35202-1234567-8"], ["Phone", "0300-1234567"]],
  [["Programme", "Matric"], ["Session", "Autumn 2026"], ["Semesters", "2"]],
  [["Semester 1", "Rs 7,500"], ["Semester 2", "Rs 7,500"], ["Next year", "Added later"]],
  [["Student", "Ayesha Khan"], ["First-year fee", "Rs 15,000"], ["Status", "Advance"]],
];

export function EnrolDemo() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const step = useCycle(STEPS.length, 2200, inView);

  return (
    <div ref={ref}>
      <DemoFrame title="New enrolment" label="A sample enrolment form that moves through four steps: student, programme, fees and review.">
        <ol className="flex items-center gap-1.5 sm:gap-2">
          {STEPS.map((name, index) => (
            <li key={name} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors duration-300 ${
                  index < step
                    ? "border-primary bg-primary text-primary-foreground"
                    : index === step
                      ? "border-primary text-primary-text"
                      : "border-border text-muted-foreground"
                }`}
              >
                {index < step ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={`hidden truncate text-xs sm:inline ${index === step ? "font-medium" : "text-muted-foreground"}`}
              >
                {name}
              </span>
              {index < STEPS.length - 1 ? <span className="h-px flex-1 bg-border" /> : null}
            </li>
          ))}
        </ol>
        <dl
          key={step}
          className="landing-rise mt-4 divide-y divide-border rounded-md border border-border"
        >
          {(BODY[step] ?? []).map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </DemoFrame>
    </div>
  );
}
