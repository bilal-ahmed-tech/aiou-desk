"use client";

import { useState, useTransition } from "react";
import { setMemberActive } from "@/app/(app)/team/actions";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/alert";

export function MemberToggle({ userId, name, active }: { userId: string; name: string; active: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [optimisticActive, setOptimisticActive] = useState(active);

  function toggle() {
    setError(null);
    const nextActive = !optimisticActive;
    setOptimisticActive(nextActive);
    
    start(async () => {
      const result = await setMemberActive({ userId, active: nextActive });
      if (!result.ok) {
        setError(result.error);
        setOptimisticActive(active); // Revert on error
      }
    });
  }

  return (
    <div className="flex flex-col items-end">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={toggle} 
        pending={pending}
        aria-pressed={optimisticActive}
      >
        {optimisticActive ? "Turn off access" : "Turn on access"}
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
