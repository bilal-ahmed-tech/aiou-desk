"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { purgeLegacyDrafts } from "@/lib/clear-drafts";
import { signIn } from "./actions";
import { Alert } from "@/components/ui/alert";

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

      <Button type="submit" size="lg" className="w-full" pending={pending}>
        Sign in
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
        <Alert variant="danger">{error}</Alert>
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
