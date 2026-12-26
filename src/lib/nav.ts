export type Role = "owner" | "assistant";

export type NavGroupId = "work" | "money" | "admin";

/** The menu sections, in the order they are shown. */
export const NAV_GROUPS: readonly { id: NavGroupId; label: string }[] = [
  { id: "work", label: "Work" },
  { id: "money", label: "Money" },
  { id: "admin", label: "Admin" },
];

export interface NavItem {
  href: string;
  label: string;
  group: NavGroupId;
  roles: readonly Role[];
  /** false = the page is not built yet, so the menu leaves it out. */
  ready: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", group: "work", label: "Dashboard", roles: ["owner", "assistant"], ready: true },
  { href: "/enrolments/new", group: "work", label: "New enrolment", roles: ["owner", "assistant"], ready: true },
  { href: "/ledger", group: "money", label: "Income and expenses", roles: ["owner", "assistant"], ready: true },
  { href: "/admissions", group: "work", label: "Admissions", roles: ["owner", "assistant"], ready: true },
  { href: "/students", group: "work", label: "Students", roles: ["owner", "assistant"], ready: true },
  { href: "/payments", group: "work", label: "Payments", roles: ["owner", "assistant"], ready: true },
  { href: "/reports", group: "money", label: "Reports", roles: ["owner"], ready: true },
  { href: "/audit", group: "admin", label: "Change history", roles: ["owner"], ready: true },
  { href: "/problems", group: "admin", label: "Problems", roles: ["owner"], ready: true },
  { href: "/team", group: "admin", label: "Team", roles: ["owner"], ready: true },
  { href: "/backup", group: "admin", label: "Backup and import", roles: ["owner"], ready: true },
  { href: "/settings", group: "admin", label: "Settings", roles: ["owner"], ready: true },
];

/** The menu items a role may open, leaving out pages that are not built yet. */
export function navFor(role: Role): readonly NavItem[] {
  return NAV_ITEMS.filter((item) => item.ready && item.roles.includes(role));
}

/** The same items split into the menu sections, leaving out empty ones. */
export function navGroupsFor(
  role: Role,
): readonly { id: NavGroupId; label: string; items: readonly NavItem[] }[] {
  const items = navFor(role);
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: items.filter((item) => item.group === group.id),
  })).filter((group) => group.items.length > 0);
}

/** True when the current page is the menu item or a page inside it. */
export function isActivePath(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
