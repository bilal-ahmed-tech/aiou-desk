"use client";

import { useState, useTransition } from "react";
import {
  finishTwoStep,
  signOutEverywhere,
  startTwoStep,
  stopTwoStep,
  type TwoStepSetup,
} from "@/app/(app)/settings/two-step-actions";
import { Button } from "@/components/ui/button";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Owner only: a six-digit code from a phone app as a second step after the password. */
export function TwoStep({ enabled }: { enabled: boolean }) {
  const [setup, setSetup] = useState<TwoStepSetup | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function begin() {
    setError(null);
    start(async () => {
      const result = await startTwoStep();
      if (result.ok) setSetup(result.data);
      else setError(result.error);
    });
  }

  function finish(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (setup === null) return;
    setError(null);
    start(async () => {
      const result = await finishTwoStep({ factorId: setup.factorId, code });
      if (result.ok) {
        setSetup(null);
        setCode("");
      } else setError(result.error);
    });
  }

  function stop() {
    setError(null);
    start(async () => {
      const result = await stopTwoStep();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <section
      aria-labelledby="two-step-title"
      className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]"
    >
      <div>
        <h2 id="two-step-title" className="text-sm font-semibold">
          Two-step sign-in
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          After the password, the app asks for a six-digit code from an authenticator app on your phone (Google
          Authenticator, Microsoft Authenticator or similar). A stolen password alone is then not enough.
        </p>
      </div>

      {setup === null ? (
        <p className="text-sm">{enabled ? "Two-step sign-in is on." : "Two-step sign-in is off."}</p>
      ) : (
        <form onSubmit={finish} noValidate className="space-y-3">
          <p className="text-sm">
            1. Scan this picture with the app, or type the key by hand. 2. Type the six digits the app shows.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data address made by the sign-in service */}
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qr)}`}
            alt="QR code for the authenticator app"
            width={176}
            height={176}
            className="rounded-md border border-border bg-white p-2"
          />
          <p className="font-mono text-xs break-all select-all">{setup.secret}</p>
          <Field label="Six-digit code" htmlFor="two-step-setup-code" required error={error ?? undefined}>
            <Input
              {...controlProps("two-step-setup-code", error ?? undefined, true)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Checking…" : "Turn on"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setSetup(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {setup === null ? (
        <div className="flex flex-wrap gap-2">
          {enabled ? (
            <Button type="button" variant="outline" size="sm" disabled={pending} onClick={stop}>
              Turn off
            </Button>
          ) : (
            <Button type="button" size="sm" disabled={pending} onClick={begin}>
              Set up
            </Button>
          )}
          <form action={signOutEverywhere}>
            <Button type="submit" variant="outline" size="sm">
              Sign out everywhere
            </Button>
          </form>
        </div>
      ) : null}
      {setup === null && error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </section>
  );
}
