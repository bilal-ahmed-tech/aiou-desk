"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPanel } from "@/components/status-panel";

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
    <StatusPanel
      icon={TriangleAlert}
      tone="danger"
      title="Something went wrong"
      message="This page could not be loaded. Try again. If it keeps happening, send the reference below to the owner."
      reference={error.digest}
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
