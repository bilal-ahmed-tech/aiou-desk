/** The income or expenses switch on the ledger page; the first option is the default. Shared with the loading placeholder. */
export const KIND_OPTIONS = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
] as const;

export type Kind = (typeof KIND_OPTIONS)[number]["value"];
