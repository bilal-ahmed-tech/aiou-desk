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
        <ol className="flex items-center gap-2">
          {STEPS.map((name, index) => (
            <li key={name} className="flex flex-1 items-center gap-2">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors duration-300 ${
                  index < step
                    ? "border-brand-600 bg-brand-600 text-white"
                    : index === step
                      ? "border-brand-600 text-brand-700"
                      : "border-neutral-300 text-neutral-600"
                }`}
              >
                {index < step ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span className={`hidden text-xs sm:inline ${index === step ? "font-medium" : "text-neutral-600"}`}>{name}</span>
              {index < STEPS.length - 1 ? <span className="h-px flex-1 bg-neutral-200" /> : null}
            </li>
          ))}
        </ol>
        <dl key={step} className="landing-rise mt-4 divide-y divide-neutral-200 rounded-md border border-neutral-200">
          {(BODY[step] ?? []).map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <dt className="text-neutral-600">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </DemoFrame>
    </div>
  );
}
