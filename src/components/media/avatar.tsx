import { cn } from "@/lib/utils";

export interface AvatarProps {
  name: string;
  /** Signed or public URL of the student's photo; falls back to initials. */
  src?: string | null | undefined;
  className?: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1];
  return ((first[0] ?? "") + (last?.[0] ?? "")).toUpperCase() || "?";
}

/** Round avatar: photo when available, initials otherwise. Decorative unless labelled. */
export function Avatar({ name, src, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xs font-semibold text-brand-800 dark:bg-brand-950 dark:text-brand-200",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed storage URLs are dynamic
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}
