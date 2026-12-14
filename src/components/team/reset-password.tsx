"use client";

import { useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
import { resetMemberPassword } from "@/app/(app)/team/actions";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Issued {
  password: string;
  expiresAt: string;
}

/** Owner only: gives an assistant a temporary password, shown once. They must choose their own at sign-in. */
export function ResetPassword({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function reset() {
    setError(null);
    start(async () => {
      const result = await resetMemberPassword({ userId });
      if (result.ok) setIssued(result.data);
      else setError(result.error);
    });
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      // The password is gone for good once the dialog closes.
      setIssued(null);
      setError(null);
    }
  }

  const expires = issued
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(issued.expiresAt))
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <KeyRound aria-hidden="true" />
        Reset password
        <span className="sr-only"> for {name}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{issued ? `Temporary password for ${name}` : `Reset ${name}'s password?`}</DialogTitle>
          <DialogDescription>
            {issued
              ? "Send it to them yourself, for example on WhatsApp. It is shown only now."
              : "They will be signed out everywhere. You get a temporary password to pass on, and they must choose their own the next time they sign in."}
          </DialogDescription>
        </DialogHeader>
        {issued ? (
          <div className="space-y-3">
            <p
              className="rounded-md border border-border bg-muted/50 px-3 py-3 text-center font-mono text-xl tracking-wider select-all"
              aria-label="Temporary password"
            >
              {issued.password}
            </p>
            <div className="flex justify-center">
              <CopyButton text={issued.password} label="Copy password" />
            </div>
            <p className="text-center text-sm text-muted-foreground">Works until {expires}.</p>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          {issued ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={reset} disabled={pending}>
                {pending ? "Resetting…" : "Reset password"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
