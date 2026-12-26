"use client";

import { useActionState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { verifyTwoStep, type TwoStepState } from "./actions";

const initial: TwoStepState = { error: null };

export function TwoStepForm() {
  const [state, action, pending] = useActionState(verifyTwoStep, initial);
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
        <Button type="submit" size="lg" className="w-full" aria-busy={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {pending ? "Checking…" : "Continue"}
        </Button>
      </fieldset>
    </form>
  );
}
