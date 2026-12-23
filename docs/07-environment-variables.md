# Environment variables: everything the project needs

Files that start with a dot, like `.env.example`, are hidden in many file viewers. This page is the
same list in a normal file. Never put real values in the repository and never paste secrets into chat.

Every value is read in one place (`src/lib/env.ts`) and checked when first used. A wrong or missing
value stops with the variable's name.

## A. Production (Vercel, Settings, Environment Variables, Production)

| Variable | Needed | What it is | Where to get it |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Required | The address of your Supabase project. Safe in the browser. | Supabase, Settings, API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Required | The public key. Safe in the browser. | Supabase, Settings, API |
| `NEXT_PUBLIC_SITE_URL` | Required | Your live address with no slash at the end. Used for the sitemap, share cards and search. | Your domain |
| `SUPABASE_SERVICE_ROLE_KEY` | Required | Server only secret. Used for password reset, recovery codes, the backup and the rate limits. | Supabase, Settings, API |
| `CRON_SECRET` | Required for the daily backup | A long random string. The scheduler sends it to `/backup/cron` and the app checks it. | You make it up |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Optional | The whole Google service account key on one line. Needed only for the Google Sheets backup and Sync now. | Google Cloud, Service accounts |
| `RATE_LIMIT_DISABLED` | Leave empty | `true` turns the rate limits off. Never set it in production. | None |

The three `NEXT_PUBLIC_` values are fixed when the app is built. Redeploy after changing them.
Without the service role key, the cron secret or the Google key, the related screens still open and
say plainly what is missing.

## B. GitHub secrets and variables for the automatic release

Settings, Secrets and variables, Actions.

| Name | Type | Needed | What it is | Where to get it |
| --- | --- | --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Secret | Required | Lets the release apply database migrations | Supabase, Account, Access Tokens |
| `SUPABASE_PROJECT_REF` | Secret | Required | The short id of the project | Supabase project URL |
| `SUPABASE_DB_PASSWORD` | Secret | Optional | The database password, if the migration step asks for it | Supabase, Settings, Database |
| `VERCEL_TOKEN` | Secret | Required | Lets the release deploy | Vercel, Account Settings, Tokens |
| `VERCEL_ORG_ID` | Secret | Required | Your Vercel account or team id | `.vercel/project.json` after `vercel link` |
| `VERCEL_PROJECT_ID` | Secret | Required | The Vercel project id | `.vercel/project.json` after `vercel link` |
| `SITE_URL` | Variable | Required | Your live address. Used for the health check after each deploy. | Your domain |

If one is missing, the release stops and says which one.

## C. GitHub variables for CI tests

None are needed. CI uses a fake backend and every value has a default. None is a secret. Set one
only to change the default.

| Variable | Default | What it sets |
| --- | --- | --- |
| `CI_BUILD_SUPABASE_URL`, `CI_BUILD_SUPABASE_KEY` | placeholders | Values the build needs to exist |
| `CI_APP_PORT` | 3000 | Port the app uses in the browser jobs |
| `CI_MOCK_PORT` | 54321 | Port of the fake backend |
| `CI_STAND_IN_KEY`, `CI_STAND_IN_SERVICE_KEY` | made up values | The fake backend's public and service keys |
| `CI_STAND_IN_ROWS` | 300 | How many made up students the browser job uses |

## D. Your computer only (`.env.local`)

Copy `.env.example` to `.env.local`. Use the same first five values as production (the first four in
table A plus `CRON_SECRET` if you test backups). These are only for local tools:

| Variable | Used for |
| --- | --- |
| `SEED_EMAIL`, `SEED_PASSWORD` | `pnpm seed`, to add demo students. Use the owner you created. |
| `E2E_OWNER_EMAIL`, `E2E_OWNER_PASSWORD` | `pnpm test:e2e`. A throwaway project only. |
| `BASE_URL`, `MOCK_URL`, `MOCK_PORT`, `ROWS`, `MOCK_ROLE` | Where the app and the fake backend run, and how much made up data it serves |
| `SWEEP_EMAIL`, `SWEEP_PASSWORD`, `SWEEP_STUDENT_ID`, `SWEEP_ADMISSION_ID` | The sign in and pages the browser check scripts use |

## Minimum to go live

- Vercel: the first five rows of table A.
- GitHub secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`,
  `VERCEL_PROJECT_ID`.
- GitHub variable: `SITE_URL`.
