import { Block } from "@/components/skeletons";

export default function BackupLoading() {
  return (
    <div className="max-w-2xl space-y-8" role="status" aria-label="Loading backup">
      <div className="space-y-2">
        <Block className="h-7 w-44" />
        <Block className="h-4 w-96 max-w-full" />
      </div>
      <div className="space-y-3">
        <Block className="h-6 w-40" />
        <Block className="h-4 w-full max-w-lg" />
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Block key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <Block className="h-6 w-48" />
        <Block className="h-4 w-full max-w-lg" />
        <Block className="h-9 w-full max-w-sm" />
        <Block className="h-9 w-full max-w-sm" />
        <Block className="h-9 w-40" />
      </div>
    </div>
  );
}
