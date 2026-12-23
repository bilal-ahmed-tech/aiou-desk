import { LogoutButton } from "@/components/app-shell/logout-button";
import { SidebarUserMenu } from "@/components/app-shell/sidebar-user-menu";
import { requireActiveUser } from "@/lib/auth";

/**
 * The mobile topbar sign-out: a compact button, since the phone header has
 * no room for the identity block the desktop sidebar footer shows.
 */
export async function UserMenu() {
  const user = await requireActiveUser();
  const name = user.fullName || user.email;

  return <LogoutButton name={name} />;
}

/**
 * The desktop sidebar footer account block. The name is the profile's
 * full_name (the login name); the email line only appears when it adds
 * something the name does not already say.
 */
export async function SidebarUser() {
  const user = await requireActiveUser();
  const name = user.fullName || user.email;
  const email = user.fullName !== "" && user.email !== "" ? user.email : null;

  return <SidebarUserMenu name={name} email={email} role={user.role} />;
}
