"use client";

import { useState, useTransition } from "react";
import { setMemberActive } from "@/app/(app)/team/actions";
import { Button } from "@/components/ui/button";

export function MemberToggle({ userId, name, active }: { userId: string; name: string; active: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle() {
    setError(null);
    start(async () => {
      const result = await setMemberActive({ userId, active: !active });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end">
      <Button variant="outline" size="sm" disabled={pending} onClick={toggle}>
        {pending ? "Working…" : active ? "Turn off access" : "Turn on access"}
        <span className="sr-only"> for {name}</span>
      </Button>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
