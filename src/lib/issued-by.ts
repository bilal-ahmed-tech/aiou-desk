export interface IssuedBy {
  teacherName: string;
  teacherPhone: string;
}

/**
 * The bottom "Issued by" line with only the parts the person chose to keep.
 * Null when nothing is chosen, so the whole line is left off.
 */
export function issuedByLine(by: IssuedBy, show: { name: boolean; phone: boolean }): string | null {
  const parts: string[] = [];
  if (show.name) parts.push(by.teacherName.trim() || "the teacher");
  if (show.phone && by.teacherPhone.trim()) parts.push(by.teacherPhone.trim());
  return parts.length > 0 ? parts.join(", ") : null;
}

export function issuedByText({ teacherName, teacherPhone }: IssuedBy): string {
  const name = teacherName.trim() || "the teacher";
  const phone = teacherPhone.trim();
  return phone ? `${name}, ${phone}` : name;
}
