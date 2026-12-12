"use client";

import { handleLogout } from "@/app/login/logout-client";

export function LogoutButton({ name }: { name: string }) {
  return (
    <form action={handleLogout}>
      <button
        type="submit"
        aria-label={`Sign out (${name})`}
        className="rounded-md whitespace-nowrap border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 transition-colors duration-150 ease-out hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        Sign out
      </button>
    </form>
  );
}
