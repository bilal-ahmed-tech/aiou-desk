"use client";

import "./globals.css";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Last resort: only shown when the page shell itself fails, so it keeps to plain markup. */
export default function GlobalError({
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
    <html lang="en">
      <body className="bg-background text-foreground">
        <main className="flex min-h-dvh items-center justify-center px-4">
          <Card as="section" raised className="w-full max-w-md p-6 text-center sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              The app could not be loaded. Try again. If it keeps happening, send the reference below to the owner.
            </p>
            {error.digest ? (
              <p className="mt-3 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>
            ) : null}
            <Button type="button" size="lg" className="mt-6 w-full" onClick={reset}>
              Try again
            </Button>
          </Card>
        </main>
      </body>
    </html>
  );
}
