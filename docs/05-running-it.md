# 05 Running it

How to run AIOU Desk on your own computer, put it on the internet, and keep it healthy.

## On your computer

You need Node 22 (`.nvmrc` says which) and pnpm.

```bash
pnpm install
cp .env.example .env.local     # fill in the Supabase values
pnpm db:migrate                # builds the database from db/migrations/
pnpm seed -- --yes             # optional: adds demo students
pnpm dev                       # http://localhost:3000
```

No Supabase yet? `pnpm stand-in` starts a fake one on port 54321 for looking around. Point
`NEXT_PUBLIC_SUPABASE_URL` at `http://127.0.0.1:54321` and sign in with `owner@example.com` and any
password. Nothing real is touched.

### Commands

| Command                                                 | What it does                                          |
| ------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm dev`, `pnpm build`, `pnpm start`                  | Run, build, run the build                             |
| `pnpm check`                                            | Types, lint and unit tests together                   |
| `pnpm typecheck`, `pnpm lint`, `pnpm test`              | One at a time                                         |
| `pnpm format:check`                                     | Is the code formatted                                 |
| `pnpm db:migrate`                                       | Apply the migrations the database does not have yet (safe to repeat; `--dry-run` only lists them) |
| `pnpm gen:types`                                        | Rebuild `src/lib/supabase/types.ts` from the database |
| `pnpm seed -- --yes`                                    | Add demo data through the app's own functions         |
| `pnpm test:e2e`                                         | Browser tests in `e2e/`                               |
| `pnpm sweep`                                            | Layout check at many widths                           |
| `pnpm a11y`                                             | Accessibility check                                   |
| `pnpm compress-e2e`, `pnpm drafts-e2e`, `pnpm tour-e2e` | Real browser flows                                    |
| `pnpm rate-limit-e2e`                                   | Proves the sign-in and download limits (needs the stand-in and `SUPABASE_SERVICE_ROLE_KEY`) |
| `pnpm dev-errors`                                       | Opens every page in `next dev` and fails on any console error or warning, hydration mismatch, failed request or error overlay |
| `pnpm stand-in`                                         | A fake Supabase for layout and flow checks            |

## Settings the server needs

Copy `.env.example` to `.env.local`. Never commit it.

| Variable                                                           | What it is for                                                                                                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase address and public key (safe in the browser)                                                                                                  |
| `NEXT_PUBLIC_SITE_URL`                                             | The public address with no slash at the end. Used for share cards, the sitemap and search. On Vercel the production address is used when this is empty |
| `SUPABASE_SERVICE_ROLE_KEY`                                        | Server only. Needed by the scheduled backup, password reset, recovery codes and the rate limits (without it the limits are off and a warning is logged) |
| `CRON_SECRET`                                                      | A long random string. The scheduler sends it to `/backup/cron`                                                                                         |
| `GOOGLE_SERVICE_ACCOUNT_JSON`                                      | The whole service account key as one line of JSON                                                                                                      |
| `SEED_EMAIL`, `SEED_PASSWORD`                                      | Only for `pnpm seed`                                                                                                                                   |
| `E2E_OWNER_EMAIL`, `E2E_OWNER_PASSWORD`                            | Only for `pnpm test:e2e` (use a throwaway project)                                                                                                     |
| `SWEEP_EMAIL`, `SWEEP_PASSWORD`                                    | The sign-in the browser checks use. Any values work against the stand-in                                                                               |
| `BASE_URL`, `MOCK_URL`, `MOCK_PORT`, `ROWS`, `MOCK_ROLE`           | Where the app and the stand-in run, and how much made-up data it serves. Defaults: `http://localhost:3000`, `http://127.0.0.1:54321`                    |
| `RATE_LIMIT_DISABLED`                                              | `true` turns the rate limits off. For local checks that sign in many times in a row. Leave empty in production                                         |

Without the service role key, the Google key or the cron secret, the related screens still open and
say plainly what is missing.

Every value is read in one place (`src/lib/env.ts`) and checked when first used, so a typo in a
URL or a too short key stops with the variable's name. Nothing environment specific is written in
the code, the scripts or the workflow: change the variable, not the file.

### GitHub variables for CI

CI works with no setup. To change one of its values, add a repository variable under Settings,
Secrets and variables, Actions, Variables. None is a secret.

| Variable | Default | What it sets |
| --- | --- | --- |
| `CI_BUILD_SUPABASE_URL`, `CI_BUILD_SUPABASE_KEY` | placeholders | The values the build needs to exist |
| `CI_APP_PORT` | 3000 | Port the app runs on in the browser jobs |
| `CI_MOCK_PORT` | 54321 | Port of the stand-in backend |
| `CI_STAND_IN_KEY`, `CI_STAND_IN_SERVICE_KEY` | made-up values | The stand-in's public key and service key |
| `CI_STAND_IN_ROWS` | 300 | How many made-up students the browser job uses |

## Going live checklist

Do these in order. The development project is for testing. Use a separate project for real data.

1. **Create a new Supabase project** for production. Note its URL, publishable key and service role
   key.
2. **Build the database.** Run `pnpm db:migrate` against it (it skips what is already applied), or
   apply `db/migrations/0001` to `0032` in order in the SQL editor.
3. **Create the owner account.** In Supabase, Authentication, Users, add the owner's email and
   password. Then give it the owner role in the SQL editor (the first owner is made by hand, later
   people are added from the Team page):

   ```sql
   insert into public.profiles (id, full_name, role)
   select id, 'Muhammad Naeem', 'owner' from auth.users where email = 'owner@yourdomain.com'
   on conflict (id) do update set role = 'owner', is_active = true;
   ```

   Sign in once. Make the 8 recovery codes in Settings and store them somewhere safe. The database
   refuses to remove or turn off the last active owner.

4. **Turn off public sign up.** In Supabase, Authentication, Sign In / Providers, switch off
   "Allow new users to sign up". The owner and team members are made through the admin API, so
   nothing breaks. Without this, anyone who knows your project URL could create an account (it would
   have no role and see nothing, but it is better closed).
5. **Turn on two-step sign-in** for the owner (Settings, Two-step sign-in) and read how to recover if the phone is lost. **Add assistants** from the Team page.
6. **Deploy to Vercel.** Follow "Releases (fully automatic)" below. Set every variable above, including `SUPABASE_SERVICE_ROLE_KEY` (the rate
   limits need it) and `CRON_SECRET`. Leave `RATE_LIMIT_DISABLED` empty. Set `NEXT_PUBLIC_SITE_URL` to your real address.
7. **Backup.** Make a Google service account, copy its JSON into `GOOGLE_SERVICE_ACCOUNT_JSON`,
   create a Google Sheet, share it with the service account email as editor, then on the Backup
   page paste the link, choose a frequency and press **Sync now**. `vercel.json` already calls
   `/backup/cron` once a day (02:00 UTC), which is all Vercel's free plan allows. "Every hour" is shown on the Backup page but switched off with a note that it needs Vercel Pro. On Pro, set `HOURLY_AVAILABLE` to `true` in `src/lib/backup-schedule.ts` and the schedule in `vercel.json` to `0 * * * *`.
8. **Storage.** Set the allowance on the Backup page to match your Supabase plan.
9. **Daily full backup (free).** The Google Sheet copy is for reading; it cannot rebuild the database. For a copy that can, the workflow `.github/workflows/backup.yml` saves every record each night, encrypts it and keeps it in GitHub for 30 days. Add the secrets `SUPABASE_SERVICE_ROLE_KEY` and `BACKUP_PASSPHRASE` (any long phrase, and keep a copy of it somewhere else, because without it the file cannot be opened) and the variable `SUPABASE_URL` in GitHub, Settings, Secrets and variables, Actions. The repository must stay private. If a run fails GitHub emails you. Run it once by hand (Actions, Daily backup, Run workflow) and check a file appears.
10. **Free plan warnings.** A free Supabase project pauses after about a week of no use and has no
   automatic database backups. The Google Sheet copy is your safety net, so keep it running. The
   paid plan adds leaked password protection and daily backups.
11. **Check.** Open `/api/health`, sign in, enrol a test student, record a payment, print a voucher,
   press Sync now, then delete the test. Also type a wrong password seven times for one email: the
   seventh try must say "Too many tries". If it never does, check `SUPABASE_SERVICE_ROLE_KEY` and
   the Vercel logs for "Rate limiting is not active".
12. Replace `public/images/campus.jpg` with a real photo you may use, if you have one.

## Looking after it

- **Daily:** look at the dashboard. The status strip should be green. Work the Needs attention
  lists.
- **Weekly:** check Backup shows a recent copy.
- **Monthly:** check storage. Free space or raise the plan before the bar reaches red.
- **After a change to the code:** `pnpm check` and the browser checks must pass. CI runs them on
  every push.

## Restoring from a full backup

Use this only for a new, empty database (a new Supabase project, or after the old one was lost).

1. Download the newest `backup-...` artifact from GitHub, Actions, Daily backup, and unzip it.
2. Decrypt it: `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in backup.json.enc -out backup.json` (it asks for the passphrase).
3. Apply the migrations to the new project (`pnpm db:migrate`) and sign in once so the owner account exists.
4. Check the file: `BACKUP_FILE=backup.json node scripts/restore-json.mjs --dry-run`
5. Restore: `BACKUP_FILE=backup.json NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/restore-json.mjs`

It stops if the database already has students, admissions or payments. A backup holds students, documents (the records), education, admissions, fees, payments, vouchers, refunds, objections, follow-ups, income and expenses, settings and the receipt counter. It does **not** hold sign-in accounts (add the team again), student passwords (never copied out of Vault), the uploaded files themselves (the records come back, the files do not) or the change history (it is saved in the file but not put back). Try a restore into a spare free project once, before you ever need it.

## If something looks wrong

| You see                                         | Likely cause                                                                 | What to do                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| "The last backup failed", sheet not shared      | The sheet is not shared with the service account email                       | Share it with that email as editor, then Try again                  |
| "The backup is late"                            | The scheduler is not calling `/backup/cron`, or `CRON_SECRET` does not match | Check the Vercel cron and the secret, then Copy now                 |
| "Storage is almost full"                        | Documents and proof used the allowance                                       | Delete old files or move to a bigger plan, then raise the allowance |
| Reset and recovery pages say the key is missing | `SUPABASE_SERVICE_ROLE_KEY` is not set                                       | Set it on the server                                                |
| "This account has no role" or "turned off"      | No profile, or the owner turned it off                                       | The owner fixes it on the Team page                                 |
| A photo will not upload                         | Wrong type, over 25 MB, or over 5 MB after shrinking                         | Use JPG, PNG, WebP or PDF and a smaller picture                     |
| "CNIC exists"                                   | The student already exists                                                   | Open the existing student                                           |
| "Changed, reload" on save                       | Someone else saved first                                                     | Reload and apply the change again                                   |
| Everything is empty or fails to load            | The Supabase project is paused (free plan)                                   | Resume it in the Supabase dashboard                                 |
| Layout looks wrong on one screen                | A real bug                                                                   | Run `pnpm sweep` for that page and open the report                  |

## History was rewritten once

On 21 December 2026 the git history of `main` and `integration/all-features` was rewritten to remove a
personal email address, the development project reference and the Supabase scratch folder from every
commit. If you cloned before that date, your copy no longer matches GitHub. Re-clone, or run
`git fetch origin && git reset --hard origin/<branch>` on a copy with nothing unsaved. Set
`git config user.email` to your GitHub noreply address, and turn on "Block command line pushes that
expose my email" in your GitHub email settings, so it does not come back. Old commits can stay
reachable by their old hashes on GitHub for a while until GitHub cleans them up.

## Not built yet

- Making already stored photos smaller (only new uploads are shrunk).
- One click restore from the backup sheet.
- Eligibility warnings, course by course tracking, AIOU challan cancellation and refund tracking,
  WhatsApp templates, referral payouts.
- Moving file storage to Cloudflare R2 was looked at (about half a day to a day of work) and set
  aside for now.

## Releases (fully automatic)

Pushing to `main` is the whole release. Nothing is clicked:

```
push to main -> Checks pass -> database migrations -> deploy to Vercel -> health check
```

`.github/workflows/release.yml` does it, one step after the other. If a step fails, the steps after it
do not run, so a broken change never goes live, and the app never goes live ahead of the database it
needs. Vercel's own deploy of `main` is switched off in `vercel.json` so there is only one way in.
Other branches still get Vercel preview deployments. Pull requests and forks never run this workflow.

### What each part needs

| Part | Where you set it | What |
| --- | --- | --- |
| **Checks** (`ci.yml`) | Nowhere. It needs no secrets | Optional repository variables `CI_*`, listed above |
| **Database migration** | GitHub, Settings, Secrets and variables, Actions, **repository secrets** | `SUPABASE_ACCESS_TOKEN` (Supabase, Account, Access Tokens), `SUPABASE_PROJECT_REF` (the letters in the project's address), and `SUPABASE_DB_PASSWORD` only if the link step asks |
| **Deploy** | Same place, **repository secrets** | `VERCEL_TOKEN` (vercel.com/account/tokens), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (both in `.vercel/project.json` after you run `vercel link` once on your computer) |
| **Health check** | Same place, a **repository variable** (the Variables tab) | `SITE_URL`, the live address, for example `https://desk.example.com`. Without it the check is skipped with a warning |
| **The live app** | Vercel, Project, Settings, Environment Variables, **Production** | Every variable in "Settings the server needs" above. The deploy job pulls these from Vercel and builds with them, so `NEXT_PUBLIC_*` values must be set there before the first release |

Never put these in the repository. They are plain repository secrets on purpose: GitHub environments
(and their approval step) need a paid plan for private repositories.

### Set it up once

1. Create the Vercel project and connect it to the GitHub repository (this is what lets Vercel see
   the code and make preview deployments). Add the production variables in Vercel.
2. On your computer run `npx vercel link`, then read `orgId` and `projectId` from `.vercel/project.json`.
3. In GitHub, Settings, Secrets and variables, Actions, add the secrets and the `SITE_URL` variable above.
4. Optional, and only if your plan allows it (branch protection on a private repository needs GitHub
   Pro): protect `main` and require the **Checks passed** status. You do not need it. The release
   workflow itself only runs after Checks pass on a push to `main`, so a failing commit can sit on
   `main` but is never migrated or deployed.
5. Test the migration part once without changing anything: Actions, Release, Run workflow on `main`,
   leave "dry run" ticked. (A manual run only works from `main`.) It lists what would run and does not deploy.
6. Merge to `main`. Watch Actions: Checks, then Release (Apply database migrations, then Deploy to Vercel).

### On the free plans

Everything above works on GitHub Free, Vercel Hobby and Supabase Free. What the free plans change:

- **GitHub Free, private repository:** no environments, no required reviewers, no branch protection.
  The release does not use them (see step 4). Anyone with write access to the repository can read
  the repository secrets, so keep write access to the owner.
- **Vercel Hobby:** cron runs once a day (already how `vercel.json` is set up) and, by Vercel's own
  terms, the plan is for personal, non-commercial use only. If this app runs your business, read
  Vercel's fair use guidelines and decide whether Pro ($20 a month) is needed. Nothing here changes
  if you upgrade later.
- **Supabase Free:** a project with no activity for about a week is paused. A paused project makes the
  migration step fail, and the run turns red with nothing deployed. Restore it in the Supabase
  dashboard and run the Release workflow again. The free plan also has no automatic backups, which is
  why the Google Sheet copy matters.

### How it behaves

- Nothing pending: the migration step says "Already up to date" and the deploy goes on.
- A migration fails: the run turns red and nothing is deployed. The live site stays on the old version.
- A migration is missing in the middle (someone changed the database by hand): it refuses and says
  which one, instead of guessing.
- The health check fails after the deploy: the run turns red with the deployment address. The site
  has the new version, so go back with `npx vercel rollback` (or Vercel, Deployments, the previous
  one, Promote). Rolling back does not undo migrations, which is why they are written to be additive.
- It never creates the owner. `pnpm db:migrate --bootstrap` does that, once, on a new project, after
  you edit `db/bootstrap-owner.sql`.
- The Vercel command line is pinned to one version in `release.yml` (`VERCEL_CLI`), because that job
  holds the production token. Update it on purpose.

Write every migration so the old app still works with it: add a column or function first, switch
the app to it in the next release, remove the old one later. The old app runs for the few seconds
between the migration and the deploy, and after a rollback.

