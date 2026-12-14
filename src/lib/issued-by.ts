export interface IssuedBy {
  teacherName: string;
  teacherPhone: string;
}

export function issuedByText({ teacherName, teacherPhone }: IssuedBy): string {
  const name = teacherName.trim() || "the teacher";
  const phone = teacherPhone.trim();
  return phone ? `${name}, ${phone}` : name;
}
