import Link from "next/link";
import type * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  /** A link that reads as a link: the accent colour, underlined on hover. */
  accent: "text-primary-text",
  /** A name or title that happens to be a link: body colour, accent and underline on hover. */
  plain: "text-foreground hover:text-primary-text",
} as const;

/**
 * Every inline text link. Addresses inside the app use the router; anything else (tel:, a download, another
 * site) is a plain anchor. Put size and layout classes in `className`.
 */
export function TextLink({
  tone = "accent",
  href,
  className,
  ...props
}: Omit<React.ComponentProps<"a">, "href"> & { href: string; tone?: keyof typeof tones }) {
  const classes = cn(
    "cursor-pointer font-medium underline-offset-2 transition-colors hover:underline focus-visible:underline",
    tones[tone],
    className,
  );
  const internal = href.startsWith("/") && props.download === undefined && props.target === undefined;
  return internal ? <Link {...(props as Omit<React.ComponentProps<typeof Link>, "href">)} href={href} className={classes} /> : <a href={href} className={classes} {...props} />;
}
