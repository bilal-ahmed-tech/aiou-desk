"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { purgeLegacyDrafts } from "@/lib/clear-drafts";
import { signIn } from "./actions";

/** The fields and the button, disabled together while the sign-in runs. */
function LoginFields() {
  const { pending } = useFormStatus();

  return (
    <fieldset disabled={pending} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" autoFocus required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending} aria-busy={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </fieldset>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const error = params.get("error");
  const notice = params.get("notice");

  // Remove anything an older version of the app left in this browser.
  useEffect(purgeLegacyDrafts, []);

  return (
    <form action={signIn} className="space-y-4">
      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700 dark:text-danger-300"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}

      {notice ? (
        <p role="status" className="rounded-md border border-border bg-muted/50 px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}

      <LoginFields />
    </form>
  );
}
