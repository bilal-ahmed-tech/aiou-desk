"use client";

import { useState, useTransition } from "react";
import { Printer } from "lucide-react";
import { makeRecoveryCodes } from "@/app/(app)/settings/recovery-actions";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Owner only: a printed set of single-use codes that get the owner back in if the password is lost. */
export function RecoveryCodes({ left }: { left: number }) {
  const [remaining, setRemaining] = useState(left);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function make(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await makeRecoveryCodes({ currentPassword: password });
      if (result.ok) {
        setCodes(result.data.codes);
        setRemaining(result.data.codes.length);
        setPassword("");
      } else setError(result.error);
    });
  }

  const text = codes?.join("\n") ?? "";

  return (
    <section
      aria-labelledby="recovery-title"
      className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]"
    >
      <div>
        <h2 id="recovery-title" className="text-sm font-semibold">
          Recovery codes
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          If you forget your password, one of these codes lets you choose a new one without email. Print them and keep
          them somewhere safe. Making a new set cancels the old one.
        </p>
      </div>
      <p className="text-sm">
        {remaining === 0 ? "You have no recovery codes yet." : `${remaining} unused ${remaining === 1 ? "code" : "codes"} left.`}
      </p>

      {codes ? (
        <div className="space-y-3 rounded-md border border-border bg-card p-4 print:border-0 print:p-0">
          <p className="text-sm font-medium">Save these now. They are shown only once.</p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-base tracking-wider">
            {codes.map((code) => (
              <li key={code} className="rounded-sm bg-muted/50 px-2 py-1.5 select-all">
                {code}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 print:hidden">
            <CopyButton text={text} label="Copy all" />
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              Print
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setCodes(null)}>
              I have saved them
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={make} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[min(14rem,100%)] flex-1 space-y-1.5">
            <Label htmlFor="recovery-password">Your current password</Label>
            <Input
              id="recovery-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={pending || password === ""}>
            {pending ? "Making codes…" : remaining === 0 ? "Make recovery codes" : "Make a new set"}
          </Button>
        </form>
      )}
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </section>
  );
}
