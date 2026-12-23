import { Block } from "@/components/skeletons";

export default function SettingsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading settings">
      <div className="space-y-2">
        <Block className="h-7 w-28" />
        <Block className="h-4 w-56 max-w-full" />
      </div>
      <div className="max-w-xl space-y-8">
        <div className="space-y-4">
          <Block className="h-5 w-32" />
          <Block className="h-9 w-full" />
          <Block className="h-9 w-full" />
          <Block className="h-9 w-28" />
        </div>
        <div className="space-y-4 border-t border-border pt-6">
          <Block className="h-5 w-44" />
          <Block className="h-5 w-full max-w-md" />
        </div>
        <Block className="h-9 w-32" />
      </div>
    </div>
  );
}
