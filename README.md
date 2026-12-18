# AIOU Desk

A desk for an AIOU education agent: enrol students, track fees by semester, record payments and
installments, print vouchers and receipts, and keep a ledger, reports and backups.

Next.js 16 (Cache Components), React 19, Tailwind 4, Supabase (Postgres, Auth, Storage, Vault).

## Run it

```bash
pnpm install
cp .env.example .env.local      # then fill in the Supabase values
pnpm dev                        # http://localhost:3000
```

Needs Node 22 (`.nvmrc`) and pnpm.

## Everyday commands

| Command | What it does |
|---|---|
| `pnpm check` | Types, lint and unit tests. |
| `pnpm build` | Production build. |
| `pnpm db:migrate` | Applies the SQL in `db/migrations/` in order. |
| `pnpm seed -- --yes` | Adds demo students through the app's own database functions. |
| `pnpm test:e2e` | Browser tests in `e2e/`. Use a disposable Supabase project. |
| `pnpm sweep` | Layout check at many screen widths. See [docs/testing.md](docs/testing.md). |

## Where things are

- `src/app/(app)/`: the signed-in pages. `src/app/login`, `src/app/forgot-password`,
  `src/app/page.tsx`: public pages. `src/app/no-access`: shown to a signed-in person whose account
  has no role or is turned off (it says which).
- `src/lib/`: money rules, data loading and helpers. `src/components/`: the screens' parts.
- `db/migrations/`: the whole database, in order. `db/tests/*.sql`: database tests, run by hand.
- `docs/system-design.md`: the plan. `docs/user-journey.md` and `docs/cases.md`: how one student
  moves through the app and which cases it handles.

## Brand and pictures

- The AIOU Desk logo (the app) is `src/components/brand/desk-logo.tsx`, with the files in
  `public/brand/` and the browser tab icon in `src/app/icon.svg`. It turns white in dark mode.
- The university logo for vouchers, receipts and statements is a separate file,
  `public/brand/aiou-logo.svg`. Replace it with the real AIOU logo (keep the name).
- Pictures on the landing and sign-in pages are slots. Until a file exists the page shows a framed
  box that says what the picture should be. The list of names and sizes is in
  `public/images/README.md`.

## Uploads

Student documents and payment proofs go to private Supabase Storage buckets. Allowed: JPG, PNG,
WebP and PDF, up to 5 MB each. The app checks the real file type, not just the name. Files are
stored as uploaded; there is no compression yet.

## Checks that run on GitHub

`.github/workflows/ci.yml` runs on every push to `main` and `integration/all-features`: repo
checks, types, lint, unit tests, a production build, browser tests and the layout check at
phone, tablet and desktop widths. One job, "Checks passed", is the gate.

## Security in short

Every server action and route checks who is calling. The database enforces the roles again with
row level security, so a mistake in the app cannot expose another person's data. Owner-only
things are the AIOU fee, commission, cancelling payments, saved student logins, team, settings
and backups. Passwords for student logins live in Supabase Vault. `/api/health` is the only
open route besides the sign-in page and the scheduler's `/backup/cron` (which needs `CRON_SECRET`).

## Deploying

Set the variables from `.env.example` in Vercel. `vercel.json` runs the Google Sheets backup
every hour; the app only copies when the frequency chosen on the Backup page is due.
Turn on leaked-password protection in Supabase under Authentication.
