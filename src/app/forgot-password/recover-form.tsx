"use client";

import { useActionState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { NewPasswordFields } from "@/components/password/new-password-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recoverOwner, type RecoverState } from "./actions";

const initial: RecoverState = { error: null };

export function RecoverForm() {
  const [state, action, pending] = useActionState(recoverOwner, initial);

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700 dark:text-danger-300"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.error}</span>
        </p>
      ) : null}
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="recover-email">Owner email</Label>
          <Input id="recover-email" name="email" type="email" autoComplete="email" autoFocus required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="recover-code">Recovery code</Label>
          <Input
            id="recover-code"
            name="code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
            className="font-mono uppercase"
            aria-describedby="recover-code-hint"
          />
          <p id="recover-code-hint" className="text-xs text-muted-foreground">
            One of the codes you printed in Settings. Each one works once.
          </p>
        </div>
        <NewPasswordFields idPrefix="recover" />
        <Button type="submit" size="lg" className="w-full" aria-busy={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {pending ? "Checking…" : "Set new password"}
        </Button>
      </fieldset>
    </form>
  );
}
