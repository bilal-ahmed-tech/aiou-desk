import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

export default function TeamLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading team">
      <PageHeader
        title="Team"
        description="Assistants can add students, record payments and upload documents. You can turn their access on or off."
        actions={<span className={buttonVariants()}>Add member</span>}
        wide
      />
      <Card as="ul" divided aria-hidden="true">
        {Array.from({ length: 2 }, (_, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 text-sm">
            <div className="space-y-1.5">
              <Block className="h-5 w-40" />
              <Block className="h-4 w-56 max-w-full" />
            </div>
            <Block className="h-8 w-32" />
          </li>
        ))}
      </Card>
    </div>
  );
}
