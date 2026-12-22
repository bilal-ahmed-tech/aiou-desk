/**
 * The one place the app reads environment variables. Nothing else in src/ may touch process.env
 * (scripts/ci-hygiene.sh fails the build if it does), so every setting has one name, one rule and
 * one clear message when it is missing or wrong.
 *
 * Each group is checked on its own, when it is first needed. A wrong optional setting such as a
 * short CRON_SECRET stops only the feature that uses it, never the whole site.
 * The names and what they do are listed in .env.example.
 */
import { z } from "zod";

/** Thrown when a setting is missing or wrong. The message says which one and how to fix it. */
export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvError";
  }
}

type Source = Record<string, string | undefined>;

const blankToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());
const httpUrl = (name: string) => z.string().trim().pipe(z.url({ protocol: /^https?$/, error: `${name} must be a web address such as https://example.com` }));

function parse<T extends z.ZodType>(schema: T, source: Source): z.output<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => {
    const name = String(issue.path[0] ?? "environment");
    const problem = issue.code === "invalid_type" ? "is missing" : `is not valid: ${issue.message}`;
    return `${name} ${problem}.`;
  });
  throw new EnvError(`${lines.join(" ")} Copy .env.example to .env.local and fill it in.`);
}

/** Where to read from. Tests pass their own object; the app uses the real environment. */
const real = (): Source => process.env;

/** The Supabase project the app talks to. Required. */
export function supabaseEnv(source: Source = real()): { url: string; publishableKey: string } {
  const env = parse(
    z.object({
      NEXT_PUBLIC_SUPABASE_URL: httpUrl("NEXT_PUBLIC_SUPABASE_URL"),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
    }),
    source,
  );
  return { url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
}

/** The key that bypasses row security, or null when it is not set. Server only. */
export function serviceRoleKey(source: Source = real()): string | null {
  const env = parse(z.object({ SUPABASE_SERVICE_ROLE_KEY: optional(z.string().trim().min(20, "that is too short to be a service role key")) }), source);
  return env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

/** The secret the scheduler sends, or null when it is not set. A short one is refused. */
export function cronSecret(source: Source = real()): string | null {
  const env = parse(z.object({ CRON_SECRET: optional(z.string().min(16, "use at least 16 characters, for example the output of: openssl rand -hex 32")) }), source);
  return env.CRON_SECRET ?? null;
}

/** The Google service account key as text, or null when backups are not set up. */
export function googleServiceAccountJson(source: Source = real()): string | null {
  const env = parse(z.object({ GOOGLE_SERVICE_ACCOUNT_JSON: optional(z.string().min(2)) }), source);
  return env.GOOGLE_SERVICE_ACCOUNT_JSON ?? null;
}

/**
 * The address the site is published at, with no trailing slash. NEXT_PUBLIC_SITE_URL wins. On
 * Vercel the production address is used when it is not set, and localhost otherwise.
 */
export function siteBaseUrl(source: Source = real()): string {
  const env = parse(
    z.object({
      NEXT_PUBLIC_SITE_URL: optional(httpUrl("NEXT_PUBLIC_SITE_URL")),
      VERCEL_PROJECT_PRODUCTION_URL: optional(z.string().trim()),
    }),
    source,
  );
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL;
  const raw = env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

/** Rate limits are on unless RATE_LIMIT_DISABLED is true. Only for local checks, never for production. */
export function rateLimitEnabled(source: Source = real()): boolean {
  const env = parse(z.object({ RATE_LIMIT_DISABLED: optional(z.enum(["true", "false", "1", "0"])) }), source);
  return !(env.RATE_LIMIT_DISABLED === "true" || env.RATE_LIMIT_DISABLED === "1");
}
