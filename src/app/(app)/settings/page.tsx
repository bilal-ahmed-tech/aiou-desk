import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RecoveryCodes } from "@/components/settings/recovery-codes";
import { SessionDates } from "@/components/settings/session-dates";
import { TwoStep } from "@/components/settings/two-step";
import { DeadlineSettingsSkeleton, GeneralSettingsSkeleton, SecuritySettingsSkeleton } from "@/components/settings/settings-skeletons";
import { SettingsForm } from "@/components/settings/settings-form";
import { requireActiveUser } from "@/lib/auth";
import { listSessions } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/dashboard");

  // The title is ready at once; each block fills in when its own data is, and none waits for another.
  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Only the owner can see this page.</p>
      </header>
      <Suspense fallback={<GeneralSettingsSkeleton />}>
        <GeneralSettings userId={user.id} />
      </Suspense>
      <Suspense fallback={<DeadlineSettingsSkeleton />}>
        <DeadlineSettings />
      </Suspense>
      <Suspense fallback={<SecuritySettingsSkeleton />}>
        <SecuritySettings />
      </Suspense>
    </div>
  );
}

async function GeneralSettings({ userId }: { userId: string }) {
  const supabase = await createClient();
  const [settingsResult, profileResult] = await Promise.all([
    supabase.from("settings").select("*").eq("id", true).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
  ]);
  const { data, error } = settingsResult;
  if (error || data === null) {
    return (
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        The settings could not be loaded.
      </p>
    );
  }
  return (
    <SettingsForm
      initial={{
        profileName: profileResult.data?.full_name ?? "",
        teacherName: data.teacher_name,
        teacherPhone: data.teacher_phone,
        noNewsDays: data.no_news_days,
        assistantCanSeeCommission: data.assistant_can_see_commission,
      }}
    />
  );
}

async function DeadlineSettings() {
  const supabase = await createClient();
  const sessions = listSessions({ back: 0, ahead: 2 });
  const dates = await supabase
    .from("session_deadlines")
    .select("session_code, admissions_close_on, fees_close_on")
    .in("session_code", sessions.map((s) => s.code));
  return (
    <SessionDates
      values={sessions.map((s) => {
        const row = dates.data?.find((d) => d.session_code === s.code);
        return {
          session: s.code,
          label: s.label,
          admissionsCloseOn: row?.admissions_close_on ?? "",
          feesCloseOn: row?.fees_close_on ?? "",
        };
      })}
    />
  );
}

async function SecuritySettings() {
  const supabase = await createClient();
  const [codesResult, factors] = await Promise.all([
    supabase.rpc("my_recovery_codes_left"),
    supabase.auth.mfa.listFactors(),
  ]);
  return (
    <>
      <TwoStep enabled={(factors.data?.totp.length ?? 0) > 0} />
      <RecoveryCodes left={codesResult.data ?? 0} />
    </>
  );
}
