"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { verifyTwoStep, type TwoStepState } from "./actions";
import { Alert } from "@/components/ui/alert";

const initial: TwoStepState = { error: null };

export function TwoStepForm() {
  const [state, action, pending] = useActionState(verifyTwoStep, initial);
  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <Alert variant="danger">{state.error}</Alert>
      ) : null}
      <fieldset disabled={pending} className="space-y-4">
        <Field label="Six-digit code" htmlFor="two-step-code" required>
          <Input
            {...controlProps("two-step-code", undefined, true)}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            autoFocus
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" pending={pending}>
          Continue
        </Button>
      </fieldset>
    </form>
  );
}
