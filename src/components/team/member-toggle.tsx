"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setMemberActive } from "@/app/(app)/team/actions";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/alert";

export function MemberToggle({ userId, name, active }: { userId: string; name: string; active: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // The label flips the moment it is pressed; it goes back by itself if the save is refused.
  const [shownActive, setShownActive] = useOptimistic(active);

  function toggle() {
    setError(null);
    start(async () => {
      setShownActive(!shownActive);
      const result = await setMemberActive({ userId, active: !active });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end">
      <Button variant="outline" size="sm" onClick={toggle} pending={pending} aria-pressed={shownActive}>
        {shownActive ? "Turn off access" : "Turn on access"}
        <span className="sr-only"> for {name}</span>
      </Button>
      {error ? (
        <InlineError size="xs" className="mt-1">
          {error}
        </InlineError>
      ) : null}
    </div>
  );
}
