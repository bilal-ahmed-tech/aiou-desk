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
      <div
        role="radiogroup"
        aria-label="View the admission as"
        className="mb-3 inline-flex rounded-md border border-border bg-card p-0.5"
      >
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={role === r.value}
            onClick={() => setRole(r.value)}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              role === r.value
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <DemoFrame title="Ayesha Khan, Matric" label={`The same admission as the ${role} sees it.`}>
        <dl className="divide-y divide-border rounded-md border border-border">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate font-mono tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          {owner
            ? "The owner sees the AIOU fee and the commission."
            : "The assistant never receives the AIOU fee or the commission."}
        </p>
      </DemoFrame>
    </div>
  );
}
