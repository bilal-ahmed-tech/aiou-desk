import { createSign } from "node:crypto";
import { googleServiceAccountJson } from "@/lib/env";

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** The Google service account from the environment, or null when it is not set up. */
export function readServiceAccount(): ServiceAccount | null {
  const raw = googleServiceAccountJson();
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ServiceAccount>;
    if (typeof parsed.client_email !== "string" || typeof parsed.private_key !== "string") return null;
    return { client_email: parsed.client_email, private_key: parsed.private_key };
  } catch {
    return null;
  }
}

const b64 = (value: string | Buffer) => Buffer.from(value).toString("base64url");

async function accessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3000,
    }),
  )}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${b64(signature)}`,
    }),
  });
  if (!response.ok) throw new Error("Google refused the sign-in. Check the service account key.");
  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) throw new Error("Google did not return an access token.");
  return body.access_token;
}

export interface SheetTable {
  title: string;
  headers: string[];
  rows: (string | number | boolean | null)[][];
}

async function call(token: string, url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (response.status === 403 || response.status === 404) {
    throw new Error("The sheet could not be opened. Share it with the service account as an editor.");
  }
  if (!response.ok) throw new Error(`Google Sheets returned an error (${response.status}).`);
  return (await response.json()) as unknown;
}

/** A cell that Sheets will not run as a formula. */
function cell(value: string | number | boolean | null): string | number | boolean {
  if (value === null) return "";
  if (typeof value === "string" && /^[=+\-@]/.test(value)) return `'${value}`;
  return value;
}

/** Replaces the content of one tab per table, creating tabs that are missing. */
export async function writeTables(sheetId: string, tables: SheetTable[]): Promise<void> {
  const account = readServiceAccount();
  if (account === null) throw new Error("Google is not set up yet.");
  const token = await accessToken(account);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`;

  const meta = (await call(token, `${base}?fields=sheets.properties.title`)) as {
    sheets?: { properties: { title: string } }[];
  };
  const have = new Set((meta.sheets ?? []).map((s) => s.properties.title));
  const missing = tables.filter((t) => !have.has(t.title));
  if (missing.length > 0) {
    await call(token, `${base}:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({ requests: missing.map((t) => ({ addSheet: { properties: { title: t.title } } })) }),
    });
  }

  await call(token, `${base}/values:batchClear`, {
    method: "POST",
    body: JSON.stringify({ ranges: tables.map((t) => `'${t.title}'`) }),
  });
  await call(token, `${base}/values:batchUpdate`, {
    method: "POST",
    body: JSON.stringify({
      valueInputOption: "RAW",
      data: tables.map((t) => ({
        range: `'${t.title}'!A1`,
        values: [t.headers, ...t.rows.map((r) => r.map(cell))],
      })),
    }),
  });
}
