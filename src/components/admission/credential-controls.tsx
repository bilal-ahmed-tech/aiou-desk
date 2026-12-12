"use client";

import { useEffect, useState, useTransition } from "react";
import {
  removeCredential,
  revealCredential,
  saveCredential,
} from "@/app/(app)/admissions/[id]/credential-actions";
import { Field, controlProps } from "@/components/ui/field";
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
import { Input } from "@/components/ui/input";

/** How long a revealed password stays on the screen. */
const SHOW_SECONDS = 30;

export function CredentialRow({
  admissionId,
  studentId,
  system,
  systemLabel,
  saved,
  username,
  canReveal,
}: {
  admissionId: string;
  studentId: string;
  system: "lms" | "cms";
  systemLabel: string;
  saved: boolean;
  username: string;
  canReveal: boolean;
}) {
  const [shown, setShown] = useState<{ username: string; password: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [pending, start] = useTransition();

  // The password hides itself, and is dropped from memory, after a short time.
  useEffect(() => {
    if (shown === null) return;
    const timer = setTimeout(() => setShown(null), SHOW_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [shown]);

  function reveal() {
    setError(null);
    start(async () => {
      const result = await revealCredential({ studentId, system });
      if (result.ok) setShown(result.data);
      else setError(result.error);
    });
  }

  function remove() {
    setError(null);
    start(async () => {
      const result = await removeCredential({ admissionId, studentId, system });
      if (result.ok) {
        setShown(null);
        setConfirmRemove(false);
      } else setError(result.error);
    });
  }

  return (
    <li className="space-y-2 py-3 text-sm first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-foreground">{systemLabel}</p>
          <p className="truncate text-xs text-muted-foreground">
            {saved ? `${username || "No username"}, password saved` : "Not saved yet"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {saved && canReveal ? (
            shown === null ? (
              <Button variant="ghost" size="sm" disabled={pending} onClick={reveal}>
                {pending ? "Opening…" : "Show password"}
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setShown(null)}>
                Hide
              </Button>
            )
          ) : null}
          {saved && canReveal && !confirmRemove ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(true)}>
              Remove
              <span className="sr-only"> {systemLabel} login</span>
            </Button>
          ) : null}
          <SaveCredential
            admissionId={admissionId}
            studentId={studentId}
            system={system}
            systemLabel={systemLabel}
            username={username}
            saved={saved}
          />
        </div>
      </div>
      {confirmRemove ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-muted px-3 py-2">
          <span className="text-xs text-foreground">
            Remove the {systemLabel} login for good? The saved password is deleted.
          </span>
          <Button variant="destructive" size="sm" disabled={pending} onClick={remove}>
            {pending ? "Removing…" : "Yes, remove it"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
            Keep it
          </Button>
        </div>
      ) : null}
      {shown !== null ? (
        <p className="rounded-md bg-muted px-3 py-2 font-mono text-sm" role="status">
          <span className="select-all">{shown.password}</span>
          <span className="ml-3 font-sans text-xs text-muted-foreground">hides in {SHOW_SECONDS} seconds</span>
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function SaveCredential({
  admissionId,
  studentId,
  system,
  systemLabel,
  username: initialUsername,
  saved,
}: {
  admissionId: string;
  studentId: string;
  system: "lms" | "cms";
  systemLabel: string;
  username: string;
  saved: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password === "") return setError("Enter the password.");
    setError(null);
    start(async () => {
      const result = await saveCredential({ admissionId, studentId, system, username, password });
      if (result.ok) {
        setOpen(false);
        setPassword("");
      } else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPassword("");
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        {saved ? "Change" : "Add"}
        <span className="sr-only"> {systemLabel} login</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate autoComplete="off" className="space-y-4">
          <DialogHeader>
            <DialogTitle>{systemLabel} login</DialogTitle>
            <DialogDescription>
              The password is stored encrypted. Only the owner can see it again, and each time is logged.
            </DialogDescription>
          </DialogHeader>
          <Field label="Username" htmlFor={`cred-user-${system}`} optional>
            <Input
              id={`cred-user-${system}`}
              autoComplete="off"
              maxLength={80}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field label="Password" htmlFor={`cred-pass-${system}`} required error={error ?? undefined}>
            <Input
              {...controlProps(`cred-pass-${system}`, error ?? undefined, true)}
              type="password"
              autoComplete="new-password"
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save login"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
