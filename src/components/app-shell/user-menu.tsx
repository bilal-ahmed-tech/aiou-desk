import { logout } from "@/app/login/actions";
import { USER_ROLES, labelOf } from "@/data/labels";
import { requireActiveUser } from "@/lib/auth";

/** Who is signed in, and the sign-out button. */
export async function UserMenu({ compact = false }: { compact?: boolean }) {
  const user = await requireActiveUser();
  const name = user.fullName || user.email;

  if (compact) {
    return (
      <form action={logout}>
        <button
          type="submit"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Sign out
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-3 border-t border-neutral-200 pt-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-neutral-600">{labelOf(USER_ROLES, user.role)}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
