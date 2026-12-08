/**
 * AIOU campuses and regional offices where Face-to-Face programmes are offered,
 * as listed in the Autumn 2026 admission advertisement.
 * A campus `code` is saved in the database: never change or reuse one.
 */

export const CAMPUSES = [
  { code: "islamabad", name: "Islamabad" },
  { code: "lahore", name: "Lahore" },
  { code: "bahawalpur", name: "Bahawalpur" },
  { code: "multan", name: "Multan" },
  { code: "karachi", name: "Karachi" },
  { code: "quetta", name: "Quetta" },
  { code: "muzaffarabad", name: "Muzaffarabad" },
  { code: "faisalabad", name: "Faisalabad" },
  { code: "gujranwala", name: "Gujranwala" },
  { code: "peshawar", name: "Peshawar" },
  { code: "rahim-yar-khan", name: "Rahim Yar Khan" },
  { code: "dg-khan", name: "D.G. Khan" },
  { code: "abbottabad", name: "Abbottabad" },
  { code: "mirpur-ajk", name: "Mirpur (AK)" },
] as const;

export type CampusCode = (typeof CAMPUSES)[number]["code"];

const CAMPUSES_BY_CODE: ReadonlyMap<string, (typeof CAMPUSES)[number]> = new Map(
  CAMPUSES.map((campus) => [campus.code, campus]),
);

export function getCampus(code: string) {
  return CAMPUSES_BY_CODE.get(code);
}
