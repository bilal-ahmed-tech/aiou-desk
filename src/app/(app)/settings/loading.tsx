import {
  DeadlineSettingsSkeleton,
  GeneralSettingsSkeleton,
  SecuritySettingsSkeleton,
} from "@/components/settings/settings-skeletons";
import { PageHeader } from "@/components/page-header";

/** Settings while they load: the real title, card titles and words, grey where the saved values go. */
export default function SettingsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading settings">
      <PageHeader
        title="Settings"
        description="Only the owner can see this page."
      />
      <GeneralSettingsSkeleton />
      <DeadlineSettingsSkeleton />
      <SecuritySettingsSkeleton />
    </div>
  );
}
