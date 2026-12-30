"use client";

import { useContext } from "react";
import Link from "next/link";
import { KeyRound, LogOut } from "lucide-react";
import { handleLogout } from "@/app/login/logout-client";
import { NavCollapsedContext } from "@/components/app-shell/nav-link";
import { Avatar } from "@/components/media/avatar";
import { USER_ROLES, labelOf, type UserRole } from "@/data/labels";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface SidebarUserMenuProps {
  /** Display name — profiles.full_name, or the email when no name is set. */
  name: string;
  /** The sign-in email, shown under the name; null when it would repeat it. */
  email: string | null;
  role: UserRole;
}

/**
 * The account block pinned to the bottom of the desktop sidebar. Expanded it
 * is a card with avatar, name, email and role plus a labelled sign-out;
 * in the icon rail it collapses to the avatar over an icon-only sign-out.
 * Reads NavCollapsedContext, so it must render inside <AppShell />.
 */
export function SidebarUserMenu({ name, email, role }: SidebarUserMenuProps) {
  const collapsed = useContext(NavCollapsedContext);
  const roleLabel = labelOf(USER_ROLES, role);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-1 py-1">
        <Avatar name={name} className="size-9" />
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href="/change-password"
                aria-label="Change password"
                className="flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground"
              />
            }
          >
            <KeyRound className="size-5" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            Change password
          </TooltipContent>
        </Tooltip>
        <form action={handleLogout}>
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="submit"
                  aria-label={`Sign out (${name})`}
                  className="flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground"
                />
              }
            >
              <LogOut className="size-5" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              Sign out
            </TooltipContent>
          </Tooltip>
        </form>
      </div>
    );
  }

  return (
    <div className="px-1 py-1">
      <div className="flex items-center gap-2.5 px-1.5 py-1">
        <Avatar name={name} className="size-9" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium text-sidebar-foreground">{name}</p>
          {email ? (
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">{roleLabel}</p>
        </div>
      </div>
      <Link
        href="/change-password"
        className="mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground"
      >
        <KeyRound className="size-4" aria-hidden="true" />
        Change password
      </Link>
      <form action={handleLogout}>
        <button
          type="submit"
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </button>
      </form>
    </div>
  );
}
