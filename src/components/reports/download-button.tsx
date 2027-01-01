"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/alert";

/**
 * A download button with a real pending state: it fetches the file, saves it
 * under `filename`, and says so if the request fails.
 */
export function DownloadButton({
  href,
  filename,
  size = "sm",
  children,
}: {
  href: string;
  filename: string;
  size?: "sm" | "default";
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
      <Button type="button" variant="outline" size={size} pending={pending} onClick={download}>
        {children}
      </Button>
      {failed ? (
        <InlineError as="span" size="xs">
          Download failed. Try again.
        </InlineError>
      ) : null}
    </span>
  );
}
