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
      className="overflow-hidden rounded-lg border border-neutral-200 bg-card shadow-card"
      aria-label={label}
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-neutral-600">Sample data</span>
      </div>
      <div aria-hidden="true" className="p-4">
        {children}
      </div>
    </figure>
  );
}
