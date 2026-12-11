import { requireActiveUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";
import { MobileNavDrawer } from "@/components/app-shell/mobile-nav-drawer";

/** The phone-only menu button and its slide-over panel. */
export async function MobileMenu() {
  const user = await requireActiveUser();
  const items = navFor(user.role).map(({ href, label }) => ({ href, label }));
  return <MobileNavDrawer items={items} />;
}
