"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteDraft } from "@/app/(app)/enrolments/new/draft-actions";
import { Button } from "@/components/ui/button";

/** Deletes one draft after a plain "are you sure". Nothing is deleted by a single stray click. */
export function DeleteDraftButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function remove() {
    setError(null);
    start(async () => {
      const result = await deleteDraft(id);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        Delete
        <span className="sr-only"> the draft for {title}</span>
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-sm">Delete this draft?</span>
      <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={remove}>
        {pending ? "Deleting…" : "Yes, delete"}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setConfirming(false)}>
        Keep it
      </Button>
      {error ? (
        <span role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {error}
        </span>
      ) : null}
    </span>
  );
}
