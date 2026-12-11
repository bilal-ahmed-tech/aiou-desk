export type Role = "owner" | "assistant";

export interface NavItem {
  href: string;
  label: string;
  roles: readonly Role[];
  /** false = the page is not built yet, so the menu leaves it out. */
  ready: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Dashboard", roles: ["owner", "assistant"], ready: true },
  { href: "/enrolments/new", label: "New enrolment", roles: ["owner", "assistant"], ready: true },
  { href: "/ledger", label: "Income and expenses", roles: ["owner", "assistant"], ready: true },
  { href: "/students", label: "Students", roles: ["owner", "assistant"], ready: true },
  { href: "/payments", label: "Payments", roles: ["owner", "assistant"], ready: true },
  { href: "/reports", label: "Reports", roles: ["owner"], ready: true },
  { href: "/audit", label: "Audit log", roles: ["owner"], ready: true },
  { href: "/team", label: "Team", roles: ["owner"], ready: true },
  { href: "/backup", label: "Backup and import", roles: ["owner"], ready: true },
  { href: "/settings", label: "Settings", roles: ["owner"], ready: true },
];

/** The menu items a role may open, leaving out pages that are not built yet. */
export function navFor(role: Role): readonly NavItem[] {
  return NAV_ITEMS.filter((item) => item.ready && item.roles.includes(role));
}

/** True when the current page is the menu item or a page inside it. "/" matches only itself. */
export function isActivePath(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
