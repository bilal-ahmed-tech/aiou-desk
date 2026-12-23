/** A plain window that holds a sample of the real screen. Not a screenshot: built from the app's own parts. */
export function DemoFrame({
  title,
  children,
  label,
}: {
  title: string;
  children: React.ReactNode;
  /** Read by screen readers instead of the moving picture. */
  label: string;
}) {
  return (
    <figure
      className="overflow-hidden rounded-lg border border-border bg-card shadow-card"
      aria-label={label}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/50 px-3 py-2 sm:px-4 sm:py-2.5">
        <span className="truncate text-sm font-medium">{title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">Sample data</span>
      </div>
      <div aria-hidden="true" className="p-3 sm:p-4">
        {children}
      </div>
    </figure>
  );
}
