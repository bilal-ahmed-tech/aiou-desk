/** Facts about the public site, used for page titles, share cards, the sitemap and search engines. */
export const SITE_NAME = "AIOU Desk";

export const SITE_TAGLINE = "Admissions, fees and payments for AIOU education agents";

export const SITE_DESCRIPTION =
  "Enrol AIOU students, track fees semester by semester, record payments and installments, and print vouchers and receipts. Built for education agents in Pakistan.";

/**
 * The address the site is published at, with no trailing slash. Set NEXT_PUBLIC_SITE_URL to your own
 * domain. On Vercel the production address is used when it is not set, and localhost otherwise.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

/** Pages a search engine may list. Everything else needs a sign-in and is kept out of search. */
export const PUBLIC_PATHS = ["/", "/login"] as const;

/** Paths that need a sign-in. robots.txt asks crawlers to stay out of them. */
export const PRIVATE_PATHS = [
  "/dashboard",
  "/admissions",
  "/students",
  "/payments",
  "/ledger",
  "/reports",
  "/team",
  "/settings",
  "/backup",
  "/audit",
  "/enrolments",
  "/vouchers",
  "/change-password",
  "/forgot-password",
  "/no-access",
  "/api",
] as const;
