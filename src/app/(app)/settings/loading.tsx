import {
  DeadlineSettingsSkeleton,
  GeneralSettingsSkeleton,
  SecuritySettingsSkeleton,
} from "@/components/settings/settings-skeletons";

/** Settings while they load: the real title, card titles and words, grey where the saved values go. */
export default function SettingsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading settings">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Only the owner can see this page.</p>
      </header>
      <GeneralSettingsSkeleton />
      <DeadlineSettingsSkeleton />
      <SecuritySettingsSkeleton />
    </div>
  );
}
