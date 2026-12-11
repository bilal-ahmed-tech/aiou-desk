/** Pure checks for ledger category names, shared by the form and the tests. */

export const CATEGORY_NAME_MAX = 60;

/** Trims the name the owner typed. Returns "" when nothing usable is left. */
export function cleanCategoryName(raw: string): string {
  return raw.trim();
}

/** A short problem for the name, or null when it is fine. */
export function categoryNameError(name: string): string | null {
  if (name === "") return "Enter a name.";
  if (name.length > CATEGORY_NAME_MAX) return `Keep it under ${CATEGORY_NAME_MAX} characters.`;
  return null;
}
