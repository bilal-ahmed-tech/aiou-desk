import { Fragment } from "react";
import { NavLink } from "@/components/app-shell/nav-link";
import { NavSectionTitle } from "@/components/app-shell/nav-section-title";
import { requireActiveUser } from "@/lib/auth";
import { navGroupsFor } from "@/lib/nav";

/**
 * The sidebar menu (md and up), in three sections: Work, Money, Admin. It
 * shows only the pages the signed-in person's role may open. On phones the
 * same sections live in the sheet behind the bottom bar's More button.
 */
export async function AppNav() {
  const user = await requireActiveUser();
  const groups = navGroupsFor(user.role);

  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {groups.map((group) => (
        <Fragment key={group.id}>
          <div role="group" aria-label={group.label} className="flex flex-col gap-1">
            <NavSectionTitle>{group.label}</NavSectionTitle>
            {group.items.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
          </div>
        </Fragment>
      ))}
    </nav>
  );
}
