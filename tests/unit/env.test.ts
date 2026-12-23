import { describe, expect, it } from "vitest";
import {
  EnvError,
  cronSecret,
  googleServiceAccountJson,
  rateLimitEnabled,
  serviceRoleKey,
  siteBaseUrl,
  supabaseEnv,
} from "@/lib/env";

const GOOD = { NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" };

describe("supabaseEnv", () => {
  it("returns the address and key", () => {
    expect(supabaseEnv(GOOD)).toEqual({ url: "https://abc.supabase.co", publishableKey: "sb_publishable_x" });
  });
  it("accepts a local address", () => {
    expect(supabaseEnv({ ...GOOD, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" }).url).toBe("http://127.0.0.1:54321");
  });
  it("names every missing setting and says how to fix it", () => {
    expect(() => supabaseEnv({})).toThrow(EnvError);
    expect(() => supabaseEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL is missing.*NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing.*\.env\.example/);
  });
  it("treats a blank value as missing", () => {
    expect(() => supabaseEnv({ ...GOOD, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "  " })).toThrow(/PUBLISHABLE_KEY/);
  });
  it("refuses an address that is not a web address", () => {
    expect(() => supabaseEnv({ ...GOOD, NEXT_PUBLIC_SUPABASE_URL: "not a url" })).toThrow(/NEXT_PUBLIC_SUPABASE_URL is not valid/);
    expect(() => supabaseEnv({ ...GOOD, NEXT_PUBLIC_SUPABASE_URL: "ftp://x.co" })).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});

describe("optional secrets", () => {
  it("are null when not set or blank", () => {
    for (const source of [{}, { SUPABASE_SERVICE_ROLE_KEY: "", CRON_SECRET: " ", GOOGLE_SERVICE_ACCOUNT_JSON: "" }]) {
      expect(serviceRoleKey(source)).toBeNull();
      expect(cronSecret(source)).toBeNull();
      expect(googleServiceAccountJson(source)).toBeNull();
    }
  });
  it("are returned when set properly", () => {
    expect(serviceRoleKey({ SUPABASE_SERVICE_ROLE_KEY: "x".repeat(40) })).toBe("x".repeat(40));
    expect(cronSecret({ CRON_SECRET: "a".repeat(16) })).toBe("a".repeat(16));
    expect(googleServiceAccountJson({ GOOGLE_SERVICE_ACCOUNT_JSON: "{}" })).toBe("{}");
  });
  it("refuse a short cron secret and a short service key, naming the setting", () => {
    expect(() => cronSecret({ CRON_SECRET: "short" })).toThrow(/CRON_SECRET is not valid.*16/);
    expect(() => serviceRoleKey({ SUPABASE_SERVICE_ROLE_KEY: "short" })).toThrow(/SUPABASE_SERVICE_ROLE_KEY is not valid/);
  });
  it("does not keep a wrong optional setting from the rest of the app", () => {
    expect(() => supabaseEnv({ ...GOOD, CRON_SECRET: "short" })).not.toThrow();
  });
});

describe("siteBaseUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and drops a trailing slash", () => {
    expect(siteBaseUrl({ NEXT_PUBLIC_SITE_URL: "https://desk.example.org/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://desk.example.org");
  });
  it("uses the Vercel address, then localhost", () => {
    expect(siteBaseUrl({ VERCEL_PROJECT_PRODUCTION_URL: "my-app.vercel.app" })).toBe("https://my-app.vercel.app");
    expect(siteBaseUrl({})).toBe("http://localhost:3000");
  });
  it("refuses a site address without http or https", () => {
    expect(() => siteBaseUrl({ NEXT_PUBLIC_SITE_URL: "desk.example.org" })).toThrow(/NEXT_PUBLIC_SITE_URL is not valid/);
  });
});

describe("rateLimitEnabled", () => {
  it("is on by default and off only when asked", () => {
    expect(rateLimitEnabled({})).toBe(true);
    expect(rateLimitEnabled({ RATE_LIMIT_DISABLED: "false" })).toBe(true);
    expect(rateLimitEnabled({ RATE_LIMIT_DISABLED: "true" })).toBe(false);
    expect(rateLimitEnabled({ RATE_LIMIT_DISABLED: "1" })).toBe(false);
  });
  it("refuses a value it does not understand instead of guessing", () => {
    expect(() => rateLimitEnabled({ RATE_LIMIT_DISABLED: "yes" })).toThrow(/RATE_LIMIT_DISABLED/);
  });
});
