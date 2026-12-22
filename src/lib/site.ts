import { siteBaseUrl } from "@/lib/env";

/** Facts about the public site, used for page titles, share cards, the sitemap and search engines. */
export const SITE_NAME = "AIOU Desk";

export const SITE_TAGLINE = "Admissions, fees and payments for AIOU education agents";

export const SITE_DESCRIPTION =
  "Enrol AIOU students, track fees semester by semester, record payments and installments, and print vouchers and receipts. Built for education agents in Pakistan.";

/** The address the site is published at, with no trailing slash. See siteBaseUrl in env.ts. */
export function siteUrl(): string {
  return siteBaseUrl();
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
