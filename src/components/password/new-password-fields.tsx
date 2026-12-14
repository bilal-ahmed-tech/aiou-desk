"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** The new password and its confirmation, with one show or hide switch for both. */
export function NewPasswordFields({ idPrefix }: { idPrefix: string }) {
  const [shown, setShown] = useState(false);
  const type = shown ? "text" : "password";

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-password`}>New password</Label>
        <Input
          id={`${idPrefix}-password`}
          name="password"
          type={type}
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={72}
          aria-describedby={`${idPrefix}-hint`}
        />
        <p id={`${idPrefix}-hint`} className="text-xs text-muted-foreground">
          At least 10 characters, with letters and a number.
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-confirm`}>Type it again</Label>
        <Input
          id={`${idPrefix}-confirm`}
          name="confirm"
          type={type}
          autoComplete="new-password"
          required
          maxLength={72}
        />
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={() => setShown((v) => !v)} aria-pressed={shown}>
        {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        {shown ? "Hide passwords" : "Show passwords"}
      </Button>
    </div>
  );
}
