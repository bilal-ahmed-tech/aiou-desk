"use client";

import { Printer } from "lucide-react";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { AdmissionForm } from "@/lib/admission-form";

const FIELDS: { key: keyof AdmissionForm; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "phone", label: "Phone number" },
  { key: "whatsapp", label: "WhatsApp number" },
  { key: "email", label: "Email" },
];

/** The preview and the printed page are the same sheet. Empty optional fields stay as a blank line. */
export function AdmissionFormSheet({ form, today }: { form: AdmissionForm; today: string }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end print:hidden">
        <Button onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          Print
        </Button>
      </div>
      <article
        aria-label="Admission form preview"
        className="paper mx-auto w-full max-w-[148mm] rounded-lg border border-neutral-200 bg-white p-8 text-neutral-900 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col items-center gap-2 border-b-2 border-neutral-900 pb-4 text-center">
          <AiouLogo height={96} />
          <h2 className="text-lg font-semibold">Admission form</h2>
          <p className="text-sm text-neutral-700">{formatDate(today)}</p>
        </header>
        <dl className="mt-6 space-y-5 text-sm">
          {FIELDS.map(({ key, label }) => (
            <div key={key}>
              <dt className="text-xs font-medium text-neutral-600">{label}</dt>
              <dd className="mt-1 min-h-7 border-b border-neutral-900 pb-1 text-base">{form[key]}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  );
}
