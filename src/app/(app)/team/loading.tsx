import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";

export default function TeamLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading team">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Team</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Assistants can add students, record payments and upload documents. You can turn their access on or off.
          </p>
        </div>
        <span className={buttonVariants()}>Add member</span>
      </header>
      <ul aria-hidden="true" className="divide-y divide-border rounded-lg border border-border bg-card">
        {Array.from({ length: 2 }, (_, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 text-sm">
            <div className="space-y-1.5">
              <Block className="h-5 w-40" />
              <Block className="h-4 w-56 max-w-full" />
            </div>
            <Block className="h-8 w-32" />
          </li>
        ))}
      </ul>
    </div>
  );
}
