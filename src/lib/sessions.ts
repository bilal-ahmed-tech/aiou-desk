/**
 * AIOU sessions: two per year, Spring and Autumn.
 *
 * A session is saved in the database as a code such as "2026-autumn".
 * The rules here MUST match the database functions `private.current_session()`
 * and `private.session_add()`: January to June is Spring, July to December is Autumn,
 * judged by today's date in Pakistan.
 */

export type SessionTerm = "spring" | "autumn";
export type SessionCode = `${number}-${SessionTerm}`;

export interface Session {
  code: SessionCode;
  year: number;
  term: SessionTerm;
  /** For screens, for example "Autumn 2026". */
  label: string;
}

const SESSION_PATTERN = /^(\d{4})-(spring|autumn)$/;
const TIME_ZONE = "Asia/Karachi";

function makeSession(year: number, term: SessionTerm): Session {
  const name = term === "spring" ? "Spring" : "Autumn";
  return { code: `${year}-${term}`, year, term, label: `${name} ${year}` };
}

export function parseSession(code: string): Session | null {
  const match = SESSION_PATTERN.exec(code);
  if (!match) return null;
  return makeSession(Number(match[1]), match[2] as SessionTerm);
}

/** Position of a session in time. Spring comes before Autumn of the same year. */
export function sessionRank(code: string): number {
  const session = parseSession(code);
  if (!session) throw new Error(`Not a session code: ${code}`);
  return session.year * 2 + (session.term === "spring" ? 0 : 1);
}

export function sessionFromRank(rank: number): Session {
  return makeSession(Math.floor(rank / 2), rank % 2 === 0 ? "spring" : "autumn");
}

/** The session `count` sessions after `code` (negative counts go back). */
export function addSessions(code: string, count: number): Session {
  return sessionFromRank(sessionRank(code) + count);
}

export function formatSession(code: string): string {
  return parseSession(code)?.label ?? code;
}

/** The year and month of a moment, in Pakistan time. */
function pakistanYearMonth(moment: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
  }).formatToParts(moment);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

export function currentSession(now: Date = new Date()): Session {
  const { year, month } = pakistanYearMonth(now);
  return makeSession(year, month <= 6 ? "spring" : "autumn");
}

/** The sessions of a student's semesters: semester 1 in the start session, then one per session. */
export function semesterSessions(startSession: string, semesterCount: number): Session[] {
  return Array.from({ length: semesterCount }, (_, index) => addSessions(startSession, index));
}

/** Sessions to choose from, oldest first: some past ones, the current one, and some ahead. */
export function listSessions(
  options: { back?: number; ahead?: number; now?: Date } = {},
): Session[] {
  const { back = 2, ahead = 3, now = new Date() } = options;
  const current = currentSession(now);
  const start = sessionRank(current.code) - back;
  return Array.from({ length: back + ahead + 1 }, (_, index) => sessionFromRank(start + index));
}

/** True once a semester's session has arrived. Matches the "due" rule in the database. */
export function isSessionDue(sessionCode: string, now: Date = new Date()): boolean {
  return sessionRank(sessionCode) <= sessionRank(currentSession(now).code);
}
