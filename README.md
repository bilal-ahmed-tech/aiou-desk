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
| `pnpm check` | Types, lint and unit tests. Runs in CI on every pull request. |
| `pnpm build` | Production build. |
| `pnpm db:migrate` | Applies the SQL in `db/migrations/` in order. |
| `pnpm seed -- --yes` | Adds demo students through the app's own database functions. |
| `pnpm test:e2e` | Browser tests in `e2e/`. Use a disposable Supabase project. |
| `pnpm sweep` | Layout check at many screen widths. See [docs/testing.md](docs/testing.md). |

## Where things are

- `src/app/(app)/`: the signed-in pages. `src/app/login`, `src/app/page.tsx`: public pages.
- `src/lib/`: money rules, data loading and helpers. `src/components/`: the screens' parts.
- `db/migrations/`: the whole database, in order. `db/tests/*.sql`: database tests, run by hand.
- `docs/system-design.md`: the plan. `docs/user-journey.md` and `docs/cases.md`: how one student
  moves through the app and which cases it handles.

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
