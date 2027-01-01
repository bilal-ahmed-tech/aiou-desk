"use client";

import { useActionState } from "react";
import { NewPasswordFields } from "@/components/password/new-password-fields";
import { Button } from "@/components/ui/button";
import { changePassword, type ChangePasswordState } from "./actions";
import { Alert } from "@/components/ui/alert";

const initial: ChangePasswordState = { error: null };

export function ChangeForm() {
  const [state, action, pending] = useActionState(changePassword, initial);

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <Alert variant="danger">{state.error}</Alert>
      ) : null}
      <fieldset disabled={pending} className="space-y-4">
        <NewPasswordFields idPrefix="change" />
        <Button type="submit" size="lg" className="w-full" pending={pending}>
          Save new password
        </Button>
      </fieldset>
    </form>
  );
}
