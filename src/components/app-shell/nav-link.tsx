"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";
import {
  BookOpen,
  Circle,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  GraduationCap,
  History,
  LayoutDashboard,
  ScrollText,
  Settings,
  TriangleAlert,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { isActivePath } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * True while the desktop sidebar is in its icon-only rail. AppShell provides
 * it; the mobile drawer never does, so links there always show their label.
 */
export const NavCollapsedContext = createContext(false);

/** Icons for the known routes; anything unmapped falls back to a dot. */
export const NAV_ICONS: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/enrolments/new": UserPlus,
  "/ledger": BookOpen,
  "/admissions": ClipboardList,
  "/students": GraduationCap,
  "/payments": CreditCard,
  "/reports": ScrollText,
  "/audit": History,
  "/problems": TriangleAlert,
  "/team": Users,
  "/backup": DatabaseBackup,
  "/settings": Settings,
};

const FALLBACK_ICON = Circle;

/**
 * One sidebar/drawer link. Expanded it shows icon + label; in the collapsed
 * rail it becomes a square icon button with a tooltip. Active state is a
 * soft brand tint — colour, weight and the aria-current attribute together.
 */
export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const collapsed = useContext(NavCollapsedContext);
  const active = isActivePath(href, pathname);
  const Icon = NAV_ICONS[href] ?? FALLBACK_ICON;

  const className = cn(
    "inline-flex items-center rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out-quint",
    collapsed ? "mx-auto size-10 justify-center" : "min-h-11 gap-2.5 px-3 py-2 md:min-h-0",
    active
      ? "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );

  const content = (
    <>
      <Icon className={cn("size-4", collapsed && "size-5")} aria-hidden="true" />
      {collapsed ? null : <span>{label}</span>}
    </>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={className}
            />
          }
        >
          {content}
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}
