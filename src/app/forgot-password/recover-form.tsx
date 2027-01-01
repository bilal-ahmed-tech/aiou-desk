"use client";

import { useActionState } from "react";
import { NewPasswordFields } from "@/components/password/new-password-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recoverOwner, type RecoverState } from "./actions";
import { Alert } from "@/components/ui/alert";

const initial: RecoverState = { error: null };

export function RecoverForm() {
  const [state, action, pending] = useActionState(recoverOwner, initial);

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <Alert variant="danger">{state.error}</Alert>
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
        <Button type="submit" size="lg" className="w-full" pending={pending}>
          Set new password
        </Button>
      </fieldset>
    </form>
  );
}
