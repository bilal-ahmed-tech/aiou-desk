import { describeAudit, type AuditEntry } from "@/lib/audit";

const ACTION_CLASS: Record<string, string> = {
  insert: "text-success-700 dark:text-success-300",
  update: "text-neutral-800 dark:text-neutral-200",
  delete: "text-danger-700 dark:text-danger-300",
};

const FIELD_CLASS = "font-medium text-neutral-700 dark:text-neutral-300";

/**
 * One diff line. Updates arrive as "Field: before → after" and get the
 * old and new values styled apart; added/removed rows arrive as
 * "Field: value" pairs.
 */
function ChangeLine({ line }: { line: string }) {
  const colon = line.indexOf(": ");
  const arrow = line.lastIndexOf(" → ");

  if (colon > 0 && arrow > colon) {
    const field = line.slice(0, colon);
    const before = line.slice(colon + 2, arrow);
    const after = line.slice(arrow + 3);
    return (
      <li className="flex flex-wrap items-baseline gap-x-1.5">
        <span className={FIELD_CLASS}>{field}:</span>
        <span className="text-neutral-500 line-through decoration-neutral-300">{before}</span>
        <span aria-hidden="true" className="text-neutral-400">
          →
        </span>
        <span className="text-neutral-800 dark:text-neutral-200">{after}</span>
      </li>
    );
  }

  if (colon > 0) {
    return (
      <li>
        <span className={FIELD_CLASS}>{line.slice(0, colon)}:</span>{" "}
        <span className="text-muted-foreground dark:text-neutral-400">{line.slice(colon + 2)}</span>
      </li>
    );
  }

  return <li className="text-neutral-500">{line}</li>;
}

/** The "what changed" cell of the audit table: a few short lines per row. */
export function AuditChanges({ entry }: { entry: AuditEntry }) {
  const { actionLabel, lines } = describeAudit(entry);
  const shown = lines.slice(0, 4);
  const extra = lines.length - shown.length;
  return (
    <div className="min-w-0">
      <span className={`text-xs font-semibold ${ACTION_CLASS[entry.action] ?? ""}`}>{actionLabel}</span>
      <ul className="mt-1 space-y-1 text-xs">
        {shown.map((line, i) => (
          <ChangeLine key={i} line={line} />
        ))}
        {extra > 0 ? <li className="text-neutral-500">+{extra} more</li> : null}
      </ul>
    </div>
  );
}
