"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath } from "@/lib/nav";

export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = isActivePath(href, pathname);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "rounded-md bg-brand-600 px-3 py-2 text-sm font-medium whitespace-nowrap text-white"
          : "rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap text-neutral-700 hover:bg-neutral-100"
      }
    >
      {label}
    </Link>
  );
}
