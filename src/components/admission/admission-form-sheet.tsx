"use client";

import Image from "next/image";
import { ScrollX } from "@/components/ui/scroll-x";
import { Printer } from "lucide-react";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { AdmissionForm } from "@/lib/admission-form";

/** A labelled box with the value written in it. An empty value leaves the box blank to fill by hand. */
function Field({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`border border-neutral-900 px-2 py-1 ${className}`}>
      <dt className="text-[10px] font-medium tracking-wide text-neutral-600 uppercase">{label}</dt>
      <dd className="min-h-5 text-sm font-medium break-words">{value}</dd>
    </div>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h3 className="mt-4 border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs font-semibold tracking-wide uppercase">
      {children}
    </h3>
  );
}

const ROWS = 3;

/** The preview and the printed page are the same sheet. */
export function AdmissionFormSheet({ form, today }: { form: AdmissionForm; today: string }) {
  // Always show at least three education lines so a blank form can be filled by hand.
  const education = [
    ...form.education,
    ...Array.from({ length: Math.max(0, ROWS - form.education.length) }, () => null),
  ];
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
        className="@container paper mx-auto w-full max-w-[210mm] rounded-lg border border-neutral-200 bg-white p-6 text-neutral-900 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-neutral-900 pb-3">
          <AiouLogo height={72} />
          <div className="order-last basis-full text-center @md:order-none @md:min-w-0 @md:flex-1 @md:basis-0">
            <h2 className="text-xl font-bold tracking-wide uppercase">Admission form</h2>
            <p className="text-sm text-neutral-700">
              {form.session !== "" ? `Session ${form.session}` : ""}
            </p>
            <p className="text-xs text-neutral-600">Printed {formatDate(today)}</p>
          </div>
          <div
            aria-label="Photo"
            className="flex h-[38mm] w-[30mm] shrink-0 items-center justify-center overflow-hidden border border-neutral-900 text-center text-[10px] text-neutral-500"
          >
            {form.photoId !== null ? (
              <Image
                unoptimized
                width={113}
                height={144}
                src={`/documents/${form.photoId}/file`}
                alt={`Photo of ${form.name}`}
                className="size-full object-cover"
              />
            ) : (
              <span className="px-1">Paste passport size photo</span>
            )}
          </div>
        </header>

        <Heading>Student</Heading>
        <dl className="grid grid-cols-2 gap-x-0 [&>div]:-mt-px [&>div]:-ml-px">
          <Field label="Name" value={form.name} className="col-span-2" />
          <Field label="Father name" value={form.fatherName} className="col-span-2" />
          <Field label="CNIC / B-Form" value={form.cnic} />
          <Field label="AIOU student ID" value={form.aiouId} />
          <Field label="Phone number" value={form.phone} />
          <Field label="WhatsApp number" value={form.whatsapp} />
          <Field label="Email" value={form.email} className="col-span-2" />
          <Field label="Address" value={form.address} className="col-span-2" />
          <Field label="District" value={form.district} />
          <Field label="Tehsil" value={form.tehsil} />
        </dl>

        <Heading>Programme</Heading>
        <dl className="grid grid-cols-2 [&>div]:-mt-px [&>div]:-ml-px">
          <Field label="Programme" value={form.programme} className="col-span-2" />
          <Field label="Mode" value={form.deliveryMode} />
          <Field label="Campus" value={form.campus} />
          <Field label="Starting session" value={form.session} />
          <Field label="Form date" value={form.submittedOn ? formatDate(form.submittedOn) : ""} />
        </dl>

        <Heading>Education</Heading>
        <ScrollX role="region" aria-label="Education details">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-[10px] tracking-wide text-neutral-600 uppercase">
                {["Level", "Degree", "Board or institute", "Roll no.", "Year", "Marks / grade"].map(
                  (h) => (
                    <th
                      key={h}
                      scope="col"
                      className="border border-neutral-900 px-2 py-1 font-medium"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {education.map((e, i) => (
                <tr key={i} className="h-8 align-top">
                  <td className="border border-neutral-900 px-2 py-1">{e?.level}</td>
                  <td className="border border-neutral-900 px-2 py-1">{e?.degree}</td>
                  <td className="border border-neutral-900 px-2 py-1">{e?.institute}</td>
                  <td className="border border-neutral-900 px-2 py-1">{e?.rollNo}</td>
                  <td className="border border-neutral-900 px-2 py-1">{e?.year}</td>
                  <td className="border border-neutral-900 px-2 py-1">{e?.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollX>

        <div className="mt-12 grid grid-cols-1 gap-8 text-center text-xs @md:grid-cols-3 @md:gap-6">
          {[
            "Signature of student",
            "Signature of father or guardian",
            "Office stamp and signature",
          ].map((t) => (
            <p key={t} className="border-t border-neutral-900 pt-1">
              {t}
            </p>
          ))}
        </div>
      </article>
    </div>
  );
}
