/**
 * Which page numbers to show: the first, the last, the current one and its neighbours.
 * A gap of more than one page becomes "gap"; a gap of exactly one page just shows that page.
 */
export function pageWindow(page: number, pages: number): (number | "gap")[] {
  if (pages <= 1) return [];
  const wanted = new Set<number>([1, pages, page - 1, page, page + 1]);
  const numbers = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (const [i, n] of numbers.entries()) {
    const before = numbers[i - 1];
    if (before !== undefined && n - before === 2) out.push(n - 1);
    else if (before !== undefined && n - before > 2) out.push("gap");
    out.push(n);
  }
  return out;
}
