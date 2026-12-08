import { NavLink } from "@/components/app-shell/nav-link";
import { requireActiveUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";

/** The menu. It shows only the pages the signed-in person's role may open. */
export async function AppNav() {
  const user = await requireActiveUser();
  const items = navFor(user.role);

  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {items.map((item) => (
        <NavLink key={item.href} href={item.href} label={item.label} />
      ))}
    </nav>
  );
}
