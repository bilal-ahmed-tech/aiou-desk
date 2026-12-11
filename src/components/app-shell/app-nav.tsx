import { NavLink } from "@/components/app-shell/nav-link";
import { requireActiveUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";

/**
 * The sidebar menu (md and up). It shows only the pages the signed-in
 * person's role may open. On phones the same links live in the slide-over
 * panel opened by MobileMenu.
 */
export async function AppNav() {
  const user = await requireActiveUser();
  const items = navFor(user.role);

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink key={item.href} href={item.href} label={item.label} />
      ))}
    </nav>
  );
}
