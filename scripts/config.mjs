// One place for every address and login the check scripts use.
// Override any of these with environment variables (see .env.example).
// Nothing here is a secret: the stand-in backend accepts any password.

const trim = (u) => u.replace(/\/$/, "");

/** Where the app under test is running. */
export const BASE_URL = trim(process.env.BASE_URL ?? "http://localhost:3000");

/** Where the stand-in backend (scripts/stand-in/server.mjs) listens. */
export const MOCK_URL = trim(process.env.MOCK_URL ?? "http://127.0.0.1:54321");

/** Port the stand-in binds to, taken from MOCK_URL unless MOCK_PORT is set. */
export const MOCK_PORT = Number(process.env.MOCK_PORT || new URL(MOCK_URL).port || 54321);

/** Sign-in used by the browser checks. Any values work against the stand-in. */
export const LOGIN_EMAIL = process.env.SWEEP_EMAIL ?? "owner@example.com";
export const LOGIN_PASSWORD = process.env.SWEEP_PASSWORD ?? "stand-in-password";

/** The Supabase project address and the service role key. The key is a secret: never commit it. */
export const SUPABASE_URL = trim(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
export const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Where a full backup is written, and which file a restore reads. */
export const BACKUP_FILE = process.env.BACKUP_FILE ?? "";
