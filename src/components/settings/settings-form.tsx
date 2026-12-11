"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { saveSettings } from "@/app/(app)/settings/actions";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SettingsValues {
  profileName: string;
  teacherName: string;
  teacherPhone: string;
  noNewsDays: number;
  assistantCanSeeCommission: boolean;
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [form, setForm] = useState({
    profileName: initial.profileName,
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
        profileName: form.profileName,
        teacherName: form.teacherName,
        teacherPhone: form.teacherPhone,
        noNewsDays: days,
        assistantCanSeeCommission: form.assistantCanSeeCommission,
      });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-4">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <div>
          <h2 className="text-sm font-semibold">Business info</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Used on vouchers, reports and reminders.</p>
        </div>
        <Field label="Your name" htmlFor="profile-name" hint="Shown in the menu above your email.">
          <Input id="profile-name" maxLength={80} value={form.profileName} onChange={(e) => setForm({ ...form, profileName: e.target.value })} />
        </Field>
        <Field label="Name for the Paid to line" htmlFor="teacher-name" hint="Used as the starting name when you print a voucher.">
          <Input id="teacher-name" maxLength={80} value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} />
        </Field>
        <Field label="Phone" htmlFor="teacher-phone" optional>
          <Input id="teacher-phone" inputMode="tel" value={form.teacherPhone} onChange={(e) => setForm({ ...form, teacherPhone: e.target.value })} />
        </Field>
        <Field label="Days without news from AIOU" htmlFor="no-news" required hint="An in-process admission with no news for this long shows on the dashboard.">
          <Input id="no-news" inputMode="numeric" aria-required className="w-28" value={form.noNewsDays} onChange={(e) => setForm({ ...form, noNewsDays: e.target.value })} />
        </Field>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <div>
          <h2 className="text-sm font-semibold">Assistant permissions</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">What assistants are allowed to see.</p>
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
            checked={form.assistantCanSeeCommission}
            onChange={(e) => setForm({ ...form, assistantCanSeeCommission: e.target.checked })}
          />
          <span>
            Assistants can see the AIOU fee and the commission
            <span className="block text-xs text-muted-foreground">Off by default. The database enforces this setting.</span>
          </span>
        </label>
      </section>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
        {message ? (
          <p
            role={message.ok ? "status" : "alert"}
            className={`flex items-center gap-1.5 text-sm ${
              message.ok
                ? "text-success-700 dark:text-success-300"
                : "text-danger-700 dark:text-danger-300"
            }`}
          >
            {message.ok ? (
              <CheckCircle2 aria-hidden="true" className="size-4" />
            ) : (
              <XCircle aria-hidden="true" className="size-4" />
            )}
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
