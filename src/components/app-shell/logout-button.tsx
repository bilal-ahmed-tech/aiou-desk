"use client";

import { handleLogout } from "@/app/login/logout-client";
import { Button } from "@/components/ui/button";

export function LogoutButton({ name }: { name: string }) {
  return (
    <form action={handleLogout}>
      <Button type="submit" variant="outline" size="sm" aria-label={`Sign out (${name})`} className="whitespace-nowrap">
        Sign out
      </Button>
    </form>
  );
}
