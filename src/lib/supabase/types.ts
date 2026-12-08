import type { Database } from "@db/types/database.types";

export type { Database };

type PublicSchema = Database["public"];

/** A row of a table, for example Tables<"students">. */
export type Tables<Name extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][Name]["Row"];

/** A row of a view, for example Views<"admission_list">. */
export type Views<Name extends keyof PublicSchema["Views"]> = PublicSchema["Views"][Name]["Row"];

/** A database enum, for example Enums<"admission_status">. */
export type Enums<Name extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][Name];

/** A database function, for example Functions<"record_payment">["Args"]. */
export type Functions<Name extends keyof PublicSchema["Functions"]> =
  PublicSchema["Functions"][Name];
