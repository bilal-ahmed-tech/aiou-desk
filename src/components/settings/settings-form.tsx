"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/(app)/settings/actions";
import { Field } from "@/components/enrolment/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SettingsValues {
  teacherName: string;
  teacherPhone: string;
  noNewsDays: number;
  assistantCanSeeCommission: boolean;
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [form, setForm] = useState({
    teacherName: initial.teacherName,
    teacherPhone: initial.teacherPhone,
    noNewsDays: String(initial.noNewsDays),
    assistantCanSeeCommission: initial.assistantCanSeeCommission,
  });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const days = Number(form.noNewsDays);
    if (!Number.isInteger(days)) return setMessage({ ok: false, text: "Enter the number of days." });
    start(async () => {
      const result = await saveSettings({
        teacherName: form.teacherName,
        teacherPhone: form.teacherPhone,
        noNewsDays: days,
        assistantCanSeeCommission: form.assistantCanSeeCommission,
      });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      <Field label="Name for the Paid to line" htmlFor="teacher-name" hint="Used as the starting name when you print a voucher.">
        <Input id="teacher-name" maxLength={80} value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} />
      </Field>
      <Field label="Phone" htmlFor="teacher-phone" optional>
        <Input id="teacher-phone" inputMode="tel" value={form.teacherPhone} onChange={(e) => setForm({ ...form, teacherPhone: e.target.value })} />
      </Field>
      <Field label="Days without news from AIOU" htmlFor="no-news" hint="An in-process admission with no news for this long shows on the dashboard.">
        <Input id="no-news" inputMode="numeric" className="w-28" value={form.noNewsDays} onChange={(e) => setForm({ ...form, noNewsDays: e.target.value })} />
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
          checked={form.assistantCanSeeCommission}
          onChange={(e) => setForm({ ...form, assistantCanSeeCommission: e.target.checked })}
        />
        <span>
          Assistants can see the AIOU fee and the commission
          <span className="block text-xs text-neutral-600">Off by default. The database enforces this setting.</span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-success-700 dark:text-success-300" : "text-sm text-danger-700 dark:text-danger-300"}>
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
