"use client";

import { useState, useTransition, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * A download button with a real pending state: it fetches the file, saves it
 * under `filename`, and says so if the request fails.
 */
export function DownloadButton({
  href,
  filename,
  children,
}: {
  href: string;
  filename: string;
  children: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);

  function download() {
    setFailed(false);
    start(async () => {
      try {
        const response = await fetch(href, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button type="button" variant="outline" size="sm" disabled={pending} onClick={download}>
        {pending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
        {children}
      </Button>
      {failed ? (
        <span role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          Download failed. Try again.
        </span>
      ) : null}
    </span>
  );
}
