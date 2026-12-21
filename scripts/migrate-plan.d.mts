export function parseApplied(output: string): Set<string>;
export function planMigrations(
  files: string[],
  applied: Set<string>,
): { pending: string[]; blocked: string[]; unknown: string[] };
