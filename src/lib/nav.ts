export type Role = "owner" | "assistant";

export interface NavItem {
  href: string;
  label: string;
  roles: Role[];
  /** false = renders greyed-out "coming soon" link */
  ready: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/",           label: "Dashboard",  roles: ["owner", "assistant"], ready: true  },
  { href: "/students",   label: "Students",   roles: ["owner", "assistant"], ready: false },
  { href: "/enrolments", label: "Enrolments", roles: ["owner", "assistant"], ready: false },
  { href: "/payments",   label: "Payments",   roles: ["owner", "assistant"], ready: false },
  { href: "/reports",    label: "Reports",    roles: ["owner"],              ready: false },
  { href: "/team",       label: "Team",       roles: ["owner"],              ready: false },
  { href: "/settings",   label: "Settings",   roles: ["owner"],              ready: false },
];

export function navFor(role: Role): readonly NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
