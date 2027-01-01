"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { addTeamMember } from "@/app/(app)/team/actions";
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
import { InlineError } from "@/components/ui/alert";

/** Owner only: creates an assistant login. They appear on the list straight away. */
export function AddMember() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (fullName.trim().length < 2) found.name = "Enter their full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = "Enter a valid email address.";
    if (password.length < 8) found.password = "Use at least 8 characters.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined) {
      document.getElementById(first)?.focus();
      return;
    }
    setSubmitError(null);
    start(async () => {
      const result = await addTeamMember({ fullName, email, password });
      if (result.ok) {
        setOpen(false);
        toast.success("Team member added.");
        setFullName("");
        setEmail("");
        setPassword("");
      } else setSubmitError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus aria-hidden="true" />
        Add member
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add team member</DialogTitle>
            <DialogDescription>
              Creates an assistant account. They can sign in straight away with this email and password.
            </DialogDescription>
          </DialogHeader>
          <Field label="Full name" htmlFor="member-name" required error={errors.name}>
            <Input {...controlProps("member-name", errors.name, true)} autoComplete="off" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="member-email" required error={errors.email}>
            <Input {...controlProps("member-email", errors.email, true)} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="member-password" required error={errors.password} hint="At least 8 characters. Share it with them directly.">
            <Input {...controlProps("member-password", errors.password, true)} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {submitError ? (
            <InlineError>
              {submitError}
            </InlineError>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" pending={pending}>
              Add member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
