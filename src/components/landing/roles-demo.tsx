"use client";

import { useState } from "react";
import { DemoFrame } from "@/components/landing/demo-frame";

type Role = "owner" | "assistant";

const ROLES: readonly { value: Role; label: string }[] = [
  { value: "owner", label: "Owner" },
  { value: "assistant", label: "Assistant" },
];

/** The one interactive demo: switch the role and see what disappears. */
export function RolesDemo() {
  const [role, setRole] = useState<Role>("owner");
  const owner = role === "owner";

  const rows: [string, string][] = [
    ["Student fee", "Rs 15,000"],
    ["Paid", "Rs 10,000"],
    ["Balance", "Rs 5,000"],
  ];
  if (owner) rows.push(["AIOU fee", "Rs 11,000"], ["Commission", "Rs 4,000"]);

  return (
    <div>
      <div role="radiogroup" aria-label="View the admission as" className="mb-3 inline-flex rounded-md border border-neutral-200 bg-card p-0.5">
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={role === r.value}
            onClick={() => setRole(r.value)}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
              role === r.value ? "bg-neutral-900 text-neutral-50" : "text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <DemoFrame title="Ayesha Khan, Matric" label={`The same admission as the ${role} sees it.`}>
        <dl className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <dt className="text-neutral-600">{label}</dt>
              <dd className="font-mono tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-neutral-600">
          {owner ? "The owner sees the AIOU fee and the commission." : "The assistant never receives the AIOU fee or the commission."}
        </p>
      </DemoFrame>
    </div>
  );
}
