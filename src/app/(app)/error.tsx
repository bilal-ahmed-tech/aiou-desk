"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 rounded-xl border border-neutral-200 bg-card px-6 py-12 text-center shadow-card">
      <span className="flex size-11 items-center justify-center rounded-full bg-danger-50 text-danger-700 dark:text-danger-300">
        <TriangleAlert className="size-5" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h1 className="text-lg font-semibold tracking-tight">Something went wrong</h1>
        <p className="max-w-md text-sm text-neutral-600">
          This page could not be loaded. Try again — if it keeps happening, send the reference
          below to the owner.
        </p>
      </div>
      {error.digest ? (
        <p className="font-mono text-xs text-neutral-500">Reference: {error.digest}</p>
      ) : null}
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
