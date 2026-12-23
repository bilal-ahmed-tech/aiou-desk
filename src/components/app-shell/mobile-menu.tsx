import { requireActiveUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";
import { BottomTabBar } from "@/components/app-shell/bottom-tab-bar";

/** The phone bottom tab bar, with the pages this role may open. */
export async function MobileMenu() {
  const user = await requireActiveUser();
  const items = navFor(user.role).map(({ href, label, group }) => ({ href, label, group }));
  return <BottomTabBar items={items} />;
}
