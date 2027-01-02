# 04 Technical

For whoever builds or looks after the software. Plain wording on purpose.

## Stack

| Part             | What                                                                      | Version                           |
| ---------------- | ------------------------------------------------------------------------- | --------------------------------- |
| App              | Next.js (App Router, Cache Components, `src/proxy.ts` for sign in checks) | 16.5                              |
| UI               | React, Tailwind CSS, shadcn style components on Base UI                   | 19, 4.3                           |
| Data and sign in | Supabase: Postgres, Auth, Storage, Vault                                  | supabase-js 2, @supabase/ssr 0.12 |
| PDF              | @react-pdf/renderer for the Reports PDF                                   | 4.9                               |
| Forms and checks | zod                                                                       | 4                                 |
| Tests            | Vitest, Playwright, axe                                                   | 5, 1.65, 4.14                     |
| Runtime          | Node 26 (pinned in `.nvmrc` and `package.json`), pnpm 10                  |                                   |

Next.js 16 differs from older versions. Before changing routing, caching or the proxy, read the
guide in `node_modules/next/dist/docs/` (the repo's `AGENTS.md` says the same).

## Folders

```
src/app/                  Pages and routes
  page.tsx                Public landing page
  login/ forgot-password/ change-password/ no-access/   Public and sign in pages
  (app)/                  Signed in pages, one folder per menu item
  api/health/             Health check (open)
  documents/[id]/file/    Streams a private file after checking who asks
src/components/           Parts of each screen, one folder per area
src/lib/                  Rules and data loading (money, voucher, drafts, backup, status wording)
src/lib/supabase/         Server, admin (service role) and proxy clients, and generated types
src/data/                 Lists: programmes, campuses, districts, tehsils, payment methods, labels
db/migrations/            The whole database, numbered 0001 to 0038
db/tests/                 SQL tests that roll themselves back
scripts/                  Stand-in backend, layout sweep, accessibility check, tours, seed, migrate
e2e/                      Playwright tests for public pages and the signed in journey
tests/unit/               Vitest unit tests
public/brand/             App logo and the AIOU university logo
public/images/            Landing page pictures
```

## Database

Everything is in numbered SQL files in `db/migrations/`. `pnpm db:migrate` applies the ones the
database does not have yet, in order. Each file records itself in `public.app_migrations`, which is
how the script knows what is done. CI refuses a gap or a duplicate number. On `main` the Release
workflow runs it for production (see Running it).

| Migration                    | What it adds                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| 0001 foundation              | Roles, profiles, settings, audit log, owner and staff helper functions                  |
| 0002 students and admissions | Students, admissions, fee lines, statuses, cancel reasons                               |
| 0003 payments                | Payments, allocations, receipt counter, balances, record, cancel                        |
| 0004 enrolment               | The enrol function, AIOU fee (semester costs), fee suggestions                          |
| 0005 workflow                | Status changes, objections, needs check, extra fees, refunds, ledger, voucher snapshots |
| 0006 documents and storage   | Document records and the three private buckets                                          |
| 0007 dashboard               | Dashboard totals and the "needs attention" views                                        |
| 0008 credentials             | Saved student logins in Vault, reveal log                                               |
| 0009 yearly fees             | One year at a time, add next year                                                       |
| 0010 dashboard by month      | Month filter and month by month                                                         |
| 0011 backup sync             | Backup settings and runs                                                                |
| 0012 edit fees, backup flag  | Edit a fee line, last backup result                                                     |
| 0013 student extras          | Extra student fields                                                                    |
| 0014 payment moves           | Move a payment between admissions                                                       |
| 0015 tehsil                  | Tehsil on the student                                                                   |
| 0016 CNIC owner only         | Only the owner may change a CNIC                                                        |
| 0017 fee due dates           | Pay the rest by                                                                         |
| 0018 drop unused             | Removes what nothing uses                                                               |
| 0019 objection resolution    | Resolve with fixed or not fixed and a note                                              |
| 0020 student education       | Degrees per student                                                                     |
| 0021 lock RLS auto enable    | Locks a Supabase helper that could change row security                                  |
| 0022 ledger totals           | Income and expense totals                                                               |
| 0023 password reset          | Reset, recovery codes, forced change, session revoke                                    |
| 0024 enrolment drafts        | Server side drafts                                                                      |
| 0025 drafts student link     | Link a draft to an existing student                                                     |
| 0026 admission list flags    | Flags that make the dashboard "See all" lists match                                     |
| 0027 check flow fixes        | Fixes found by the full flow test                                                       |
| 0028 storage status          | Storage and database size for the status strip                                          |
| 0029 commission by line      | Whole or half programme at enrolment; commission counted per fee line and month         |
| 0030 annual programmes       | Matric and FSc: one fee a year (terms_per_year); commission kept on paid lines when cancelled |
| 0031 audit hardening         | Indexes for foreign keys that are looked up or cascaded                                 |

### Main tables

students, admissions, fee_items (semester or extra), semester_costs (the AIOU fee per fee line,
owner only), payments, payment_allocations (which fee each payment filled), refunds,
receipt_counter, objections, documents, student_education, student_credentials (and
`private.credential_secrets` in Vault), credential_reveals, ledger_categories, ledger_entries,
voucher_snapshots, enrolment_drafts, profiles, settings, audit_log, backup_runs,
owner_recovery_codes, recovery_attempts, app_migrations.

### Views

admission_money, admission_balances, admission_list, fee_item_balances, fee_item_status,
payment_ledger, and the dashboard lists attention_objections, attention_unchecked,
attention_no_news, attention_balances, attention_advance, attention_aiou_fees,
attention_next_year.

### Functions the app calls

All money and status changes go through functions so the rules live in one place:
enrol_student, record_payment, void_payment, move_payment, record_refund, void_refund,
set_discount, update_fee_item, add_extra_fee, add_year_fees, set_fee_due_date,
set_admission_status, add_objection, resolve_objection, set_needs_check, mark_checked,
add_document, set_credential, reveal_credential, remove_credential, add_ledger_entry,
void_ledger_entry, save_voucher_snapshot, suggest_fees, dashboard_month, dashboard_by_month,
ledger_totals, storage_status, hit_rate_limit (server only, see Rate limits below), and the password
and recovery helpers. They run with elevated
rights inside the database, check who is calling, and are not callable by anonymous visitors.

## Security model

- **Sign in** is Supabase Auth. `src/proxy.ts` sends a signed out visitor to `/login`.
- **Two roles**, owner and assistant, stored in `profiles`. A person with no profile or a turned off
  profile gets the no access page.
- **Row level security is on for every table.** Helper functions `private.is_owner()` and
  `private.is_staff()` decide access in the database. The assistant cannot read the AIOU fee,
  commission or credential secrets even with a hand made request.
- **Every server action checks the caller** before it touches data, and the database checks again.
- **Money is append only.** Payments are cancelled, never deleted. Fee, discount, status and
  payment changes write to `audit_log`.
- **Rate limits.** See the next section. Sign-in, recovery, password change, password reveal,
  uploads, downloads, import, Sync now, team changes and document views are all counted.
- **Headers.** A content security policy, frame options and the other standard headers are set on
  every page in `next.config.ts`.
- **Open routes** are only the landing page, sign in, forgot password, `/api/health`,
  `/backup/cron` (needs `CRON_SECRET`), and the search files (`robots.txt`, `sitemap.xml`,
  `manifest.webmanifest`, the share picture).
- **Service role key** is used only on the server for the scheduled backup, password reset, recovery
  codes and the rate limit counter. It is never sent to the browser.
- **Secrets are never committed.** CI scans for env files and fails the build if it finds one.
- **Never turn off TLS checks** to make a request work.

## Rate limits

Why: sign-in and recovery can be guessed at, and downloads, imports, uploads and Sync now are
expensive. A counter stops a flood without bothering real staff.

How it works:

- `public.rate_limits` holds one row per bucket and time window. `public.hit_rate_limit(bucket,
  limit, window)` adds one and answers allowed, remaining and retry_after. Only the server's
  service role key may call it, so nobody can fill another person's bucket. Row security is on with
  no policy, so nobody can read the table either.
- The bucket name is a hash of the rule and the person (address, email or user id). No address or
  email is stored.
- The limits are in `src/lib/rate-limit-core.ts` (`RULES`). The code that counts is
  `src/lib/rate-limit.ts` (`checkLimit`, `limitError` for actions, `limitResponse` for routes).

| Rule | Limit | Who is counted |
| --- | --- | --- |
| Sign-in, any email | 20 in 10 minutes | The visitor's address |
| Sign-in, one email | 6 in 10 minutes | That email from that address, so a stranger cannot lock the owner out |
| Recovery code | 10 in 15 minutes | The address (the database also locks each email after five wrong tries) |
| Change own password | 5 in 10 minutes | The signed in user |
| Show a student's password | 20 in 10 minutes | The signed in user |
| Upload a document | 40 in 10 minutes | The signed in user |
| Download backup, CSV or PDF | 10 in 10 minutes | The signed in user |
| Import students | 5 in 10 minutes | The signed in user |
| Sync now | 6 in 10 minutes | The signed in user |
| Team changes | 15 in 10 minutes | The signed in user |
| Open a stored document | 120 in 1 minute | The signed in user |

What the person sees: "Too many tries. Please wait 5 minutes and try again." Downloads and file
views answer HTTP 429 with a `Retry-After` header.

When the counter cannot run (no service role key, the database cannot be reached, or
`RATE_LIMIT_DISABLED=true` for local checks) the try is allowed and the server logs a warning once.
That is a deliberate choice: a broken counter must not lock the agency out of its own app. The
visitor's address comes from `x-real-ip`, then the first `x-forwarded-for` value. Vercel sets both and
replaces anything the visitor sent. Behind any other proxy, make sure it does the same.

Windows are fixed, so a burst across the edge of two windows can reach twice the limit once.

## Configuration

The app reads environment variables in one file only, `src/lib/env.ts`. Each group is checked with
zod, and a missing or malformed value stops with the variable's name and "Copy .env.example to
.env.local and fill it in", instead of failing somewhere else. `scripts/ci-hygiene.sh` fails if
`process.env` appears anywhere else in `src/`. The check scripts take their addresses and sign-in from
`scripts/config.mjs` (`BASE_URL`, `MOCK_URL`, `MOCK_PORT`, `SWEEP_EMAIL`, `SWEEP_PASSWORD`), and
the hygiene check fails if a script hard-codes `localhost` or `127.0.0.1`. The one exception is
`next.config.ts`, which runs before the app and reads `NODE_ENV` and the Supabase address itself.

## Uploads and files

- Three private buckets: `documents` (student files), `payment-proofs` (payment screenshots, staff)
  and `aiou-proofs` (AIOU challan screenshots, owner only). Each allows JPG, PNG, WebP and PDF up to
  5 MB. Files can be added and read through the API but not overwritten or deleted by it.
- `src/app/documents/[id]/file/route.ts` checks the caller and then redirects to a link that works
  for 60 seconds.
- The server checks the real file type (its first bytes), not the name.
- **Shrinking** (`src/lib/image-compress.ts`, `image-resize.ts`): in the browser, a photo longer
  than 2000 px is scaled so the long side is 2000 px and saved as WebP at quality 0.8. A photo under
  150 KB is left alone. If the result is not at least 5 percent smaller the original is sent.
  Phone rotation is respected. It never blocks an upload: any failure sends the original. PDFs and
  CSVs are never touched. Files already stored are not changed.
- Drag and drop, file chooser and paste all go through one component (`FileDropzone`).

## Drafts

`enrolment_drafts` keeps each person's half filled enrolment on the server. One person can keep 20.
A draft lives 30 days after its last change. Passwords, photos and files are stripped in the
browser, again on the server, and the database refuses them. Saves carry a version, so a change
from another tab is detected and the person chooses which copy to keep. Failed saves retry after 3
seconds, 10 seconds, then every 30 (`src/lib/draft-saver.ts`). Old browser stored drafts are wiped
on the sign in page and on the enrolment form (`clear-drafts.ts`).

## Backup and status

- `/backup/cron` is called once a day by Vercel (`vercel.json`) with `CRON_SECRET`. It copies to the
  owner's Google Sheet only when the chosen frequency is due. Tables are written as readable
  sheets. Passwords are never copied. Documents stay in Storage and the sheet keeps only names.
- Every run is stored in `backup_runs` and the last result is kept on `settings`, so the strip can
  show the state: worked, failed (with a plain reason), late (more than twice the chosen
  frequency), waiting, or not set up. `src/lib/system-status.ts` turns these into the wording.
- Storage and database size come from the `storage_status` function. The bar turns amber from 80
  percent and red from 95 percent of the allowance set on the Backup page.
- Downloads (`/backup/export`) are CSV or JSON per table, and the CSV guards against formulas.
  Import (`src/lib/import-students.ts`) skips bad lines and existing CNICs, up to 500 per file.

## Pictures, brand and search

- The app logo is `src/components/brand/desk-logo.tsx` with files in `public/brand/`. The AIOU
  university logo for papers is `public/brand/aiou-logo.png` (480 px wide, transparent, 27 KB) shown
  96 px tall.
- `MockImage` shows a real picture when the file exists and a labeled placeholder with alt text when
  it does not. The landing page uses `feature-voucher.png` and `campus.jpg` from `public/images/`.
- Metadata, canonical address, structured data, `robots.txt`, `sitemap.xml`, the manifest and the
  share picture come from `NEXT_PUBLIC_SITE_URL`. Private pages ask search engines not to list
  them.

## Accessibility and layout rules the code follows

Target is WCAG 2.2 AA. Controls work with a keyboard, dialogs trap and return focus, touch targets
are big enough (the layout sweep fails any control that is too small), colour is never the only signal, reduced motion is respected, and the layout is
checked from 280 to 2500 px in light and dark. Phone lists use a stacked row component
(`phone-rows.tsx`) and tables appear from the large breakpoint. Long tab rows scroll with the open
tab kept in view (`scroll-active.tsx`).

## Security review (December 2026)

The app was re-audited against a checklist for AI built apps and the OWASP Top 10 (2025).

Checked and fine: no known vulnerable packages (`pnpm audit`); no secrets or source maps in the
files sent to the browser; `/.env`, `/.git/config` and source files are not served; security headers
(CSP, HSTS, nosniff, frame and referrer policies) are set; every table has row level security and no
anonymous access; every database function that staff can call checks who is calling; every server
action checks the signed in user; no open redirects; CSV exports neutralise formula characters; file
types are sniffed on upload; passwords and codes use a secure random source; rate limits protect
sign in, recovery and downloads; there is a branded not found page and a last resort error page.

Known limits, stated honestly:

- The CSP allows inline scripts (`'unsafe-inline'`) because Next.js needs nonces for a strict one.
  This is reduced by never rendering user supplied HTML and by `object-src 'none'`.
- There is no error monitoring or alerting. Vercel's free logs are kept for about an hour. A free
  tier of an error tracker would close this gap.
- Leaked password protection in Supabase Auth needs a paid plan.
- Supabase's session cookies are readable by page scripts by design.
- Supabase Auth dashboard settings (sign up off, email options) are manual. See the going live list.
- GitHub Actions are pinned by version tag, not commit hash. Dependabot proposes updates weekly.
- Behaviour against the real Supabase, Vercel and Google Sheets was not tested from the build
  environment.

## Admission form print page

`/admission-form` (owner only) lists admissions by student name or phone and previews the sheet
(`admission-form-sheet.tsx`, A4, same sheet on screen and in print). `buildAdmissionForm()` in
`src/lib/admission-form.ts` is the one place that decides what appears: student identity and
contact, programme, education rows and the current photo id (shown through the signed-in
`/documents/[id]/file` route). The queries select only those columns, so fees, discounts,
commission, notes, referral, status and passwords are never read.
`tests/unit/admission-form.test.ts` checks none of them can appear. The page content sits inside
`Suspense` (the dev-mode crawler caught this once).

## Dashboard chart

`MoneyChart` (`src/components/dashboard/money-chart.tsx`) uses Recharts. It reuses the monthly
figures the dashboard already loads (`trendForYear()` in `src/lib/trend.ts` fills the twelve months),
so it adds no database query. Colours come from the `--chart-1` and `--chart-2` tokens in
`globals.css`, which differ in the dark theme. The drawing is hidden from screen readers and a
visually hidden table carries the same numbers. Recharts' own keyboard layer is turned off because
it made a focusable element inside a hidden one.

## Fixing mistakes, follow-ups (migrations 0033 and 0034)

Records are never deleted, so mistakes are fixed by editing safe fields or by cancelling.

- `update_admission_details` (staff) sets the AIOU student ID and form date. `correct_admission_programme` (owner) changes programme, mode, campus and starting session, refuses cancelled admissions and a duplicate active programme and session. Cancel reason `entered_by_mistake` was added.
- `remove_document` (staff) sets `replaced_at` on a document, which hides it. The row and the stored file stay.
- `follow_ups` holds notes per admission. Writes go through `add_follow_up` and `complete_follow_up`; direct insert, update and delete are not granted, and a trigger refuses deletes and edits other than marking done. The view `attention_followups` (security invoker) feeds the dashboard list "Follow-ups due".
- WhatsApp messages are built in `src/lib/whatsapp-messages.ts` and opened as `wa.me` links. Nothing is sent by the app.
- Tests: `db/tests/edit_admission.sql` and `db/tests/followups_documents.sql` (run in the SQL editor, each ends in a rollback and reports how many checks passed), `tests/unit/edit-actions.test.ts`, `tests/unit/whatsapp-messages.test.ts`.

## Full backup and restore

`scripts/backup-json.mjs` reads every table the business needs with the service role and writes one JSON file (`format: 1`). `scripts/restore-json.mjs` checks the file (`--dry-run`), refuses a database that already has students, admissions or payments, inserts the tables in the order listed in `scripts/backup-core.mjs` (a table after the tables it points to), clears created_by style columns for accounts that do not exist, adds missing ledger categories and updates the single settings and receipt counter rows. The change history is archived but not restored, because the database numbers it itself. `.github/workflows/backup.yml` runs the backup nightly, encrypts it with AES-256 (`openssl`, passphrase secret) and keeps it as a 30 day artifact. `tests/unit/backup-core.test.ts` covers the ordering and file checks. The insert step has not been run against a real Supabase database from the build environment, so do a trial restore into a spare project first.

## Error log (migration 0035)

`src/instrumentation.ts` still prints one JSON line per error and now also calls `recordError` (`src/lib/error-log.ts`), which writes route, kind, a scrubbed message (CNIC, phone and email patterns removed, 300 letters) and the Next.js digest through `public.log_app_error` with the service role. It is best effort, never throws, and writes at most 20 a minute per server instance. `public.app_errors` is readable by the owner only and trims itself to 90 days. The owner sees it on `/problems`. `tests/unit/error-log.test.ts` covers scrubbing and the limit. Not run end to end against real Supabase from the build environment (the stand-in cannot execute the function); the function itself was tested in the database.

## Two-step sign-in

Uses Supabase's built-in TOTP factors (free on every plan; nothing to switch on for TOTP). `requireActiveUser` sends an owner whose session is `aal1` but who has a verified factor (`nextLevel` is `aal2`) to `/two-step`, so every page and every server action refuses until the code is entered. Assistants are not asked. The lookup happens once per request and a failed lookup counts as "no second step needed" so a sign-in service hiccup cannot lock the owner out of the app (row level security is unchanged and is not tied to the assurance level). Setting up, switching off and signing out everywhere are in `src/app/(app)/settings/two-step-actions.ts`; the code entry page is `src/app/two-step`. Entry is limited by the `twoStep` rate rule per user. Not run against real Supabase from the build environment: the stand-in has no factors, so the checks cover the owner without a second step and the pages' layout and accessibility only. Try it once on the real project before relying on it.

## Money collected by team member and programme (migration 0036)

`public.report_collections(year)` (owner only, security definer) sums posted payments by `paid_on` year grouped by the profile that created them and by the admission's programme. `loadCollections` in `src/lib/reports.ts` returns an empty list on any error so the rest of the report never depends on it.

## Last dates, student export, reopen (migration 0037)

`session_deadlines` (one row per session, `id` kept so the audit trigger works) is written only by `set_session_deadlines` (owner). `upcomingDeadlines` in `src/lib/deadlines.ts` picks dates within 30 days for the dashboard banner. `/students/<id>/export` (owner, rate limited as a download) returns one student's records as JSON, without saved passwords. Reopening a cancelled admission uses the existing `set_admission_status` (owner only, already in migration 0005); the new button is `reopen-admission.tsx`. Tests: `tests/unit/deadlines.test.ts`; the table and function were exercised in the database in a rolled back transaction. The export route has only been checked for the button and typing here, not downloaded against real data.

## Motion

Two easing curves are defined once in `globals.css`: `--ease-out-quint` (things arriving start fast and settle gently) and `--ease-in-quad` (things leaving speed up). Utilities `ease-out-quint` and `ease-in-quad` use them. Enter animations of dialogs, popovers, menus and tooltips run 200 ms (menus 100 ms) with the first curve and leave in 100 to 150 ms with the second; the default CSS `ease` is no longer used for them. Pages fade in and rise 4 px over 300 ms. Hover and focus colour changes keep 150 ms with the first curve. `prefers-reduced-motion` still cuts every animation to near zero. Bulk "Mark these as checked" is `src/app/(app)/admissions/bulk-actions.ts`, owner only, at most 50 at a time, tested in `tests/unit/bulk-actions.test.ts`.

## How pages load (streaming)

Signed-in pages do not wait for all of their data before showing anything. Each page renders its title, buttons, month or filter pickers and search box at once (these need only the address, not the database) and puts every block that needs data behind its own `<Suspense>` with a grey placeholder of the same size, so each block appears when it is ready and nothing waits for a slower neighbour. The pattern, as used on Payments, Students, Admissions, Income and expenses and Change history:

- The page awaits only the address (`searchParams`), which takes no time, and reads the filters from it.
- The count line (`PaymentsCount`) and the table (`PaymentsList`) are separate async components, each in its own `Suspense`. The count line keeps `min-h-5`, so it does not move the page when the number arrives.
- Both ask the same question, so the loader is wrapped in React's `cache()` (`const loadPayments = cache(searchPayments)`), which makes it one database call per request. The arguments must be plain values for the cache to match them.
- A placeholder inside a sentence or paragraph must be `InlineBlock` (a span). A `div` inside a `p` is not valid HTML and makes the browser break the page during streaming (the app tour reported it as a hydration error).
- Changing a filter does not remount the `Suspense`, so the old table stays until the new one is ready instead of flashing a placeholder.

The dashboard is split into the figures, the chart, the work list and the recent activity, each on its own. Reports has the month table, then money collected and commission together in one boundary (so the page does not jump when one arrives before the other). Settings has three blocks (general, last dates, security), the student page loads the photo and the payments tab on their own, and Team, Problems and Drafts load their list behind the title. Pages that cannot show anything useful without all of their data (the enrolment form, the receipt, voucher and statement) still use the route's `loading.tsx`.

`node scripts/stream-check.mjs` checks this (see the testing notes).

### Buttons that stay put

- **Running an action:** `<Button pending={pending}>` keeps the label exactly as it is (so the button keeps its width and nothing beside it moves), draws a small spinner over it, keeps the colour, ignores presses until the action is done and sets `aria-busy`. Do not swap the label for "Saving…": a longer or shorter word changes the width and moves the buttons next to it. The spinner shows about 50 ms after the press.
- **Sections that arrive late:** the placeholder in `<Suspense fallback=…>` has the height the section usually ends up at (`SectionPlaceholder` on the admission page, the status strip and chart on the dashboard, the two buttons on Income and expenses, the account button in the phone header), so the buttons below do not get pushed down. A block that only exists sometimes (the AIOU last dates notice) opens up smoothly with the `grow-in` class instead of jumping.
- If you change the height of one of these sections, change its placeholder too. `node scripts/button-shift.mjs` tells you if you forgot.

## Faster lists (migration 0038)

Three views (`admission_money`, `attention_aiou_fees`, `admission_commission_by_month`) asked "may this person see
commission?" once per row. They now ask once per query by writing `(select private.can_see_commission())`. The
columns and rows are identical. Measured on the dev database with 800 admissions (owner): AIOU fees list 186 ms to
12 ms, admissions list 193 ms to 25 ms. Assistants were already fast and are unchanged. The balances list
(`attention_balances`, about 109 ms at 800) is not changed yet.

## Spring and elastic edge

`--ease-spring` (in `globals.css`) is a spring curve that goes a little past its end and settles. Dialogs and the phone bottom sheet open with it; menus keep the plain ease so they do not wobble. `src/components/elastic-edge.tsx` lets the page give a little (up to 56 px, with growing resistance) when a mouse or trackpad pushes past the top or bottom, then springs back. It only runs with a fine pointer and normal motion settings; phones already do this natively. Sideways scrollers (tables, filter chips, student tabs) use `scroll-x` so reaching their end never swipes the page back, and tab strips also use `snap-strip`.

## Search and shortcuts (command palette)

`src/components/app-shell/command-palette.tsx` holds the Ctrl K / ⌘ K palette and the G then letter shortcuts. It gets the pages the person may open from the same list as the menu, so an assistant never sees owner pages. Typing turns into "Find students" and "Find admissions" links using the `q` parameter those pages already read. The list has a fixed height so the box never resizes while typing. The header buttons open it with a window event, so there is one palette per page. Letter shortcuts are ignored in text boxes, with Ctrl, ⌘ or Alt held, and while any dialog is open.

## Phone menu, icons and offline notice

The phone "More" sheet lists one item per row (icon, label, arrow) so a long label never wraps; labels are kept on one line and cut with an ellipsis only if the screen is narrower than 280 px. Every page in the menu has its own icon in `NAV_ICONS` (`nav-link.tsx`); the dot is only a fallback for a page added later. `offline-banner.tsx` floats a notice over the page while the browser reports no connection and removes it when the connection returns; it never moves the page.

## Versions

Node 26 (the current long-term-support line, set in `.nvmrc` and `package.json`; Vercel runs it too). TypeScript stays on 6.0 on purpose: version 7 builds the app fine, but `typescript-eslint` does not support it yet, which would break linting. Move to 7 once typescript-eslint says it supports it. The Supabase packages (`@supabase/supabase-js`, `@supabase/ssr`, the `supabase` command line tool) were deliberately left as they were.

## Messages (toasts) and final polish

- `src/lib/toast.ts` holds a small store: `toast.success`, `toast.error`, `toast.info`. Same message twice shows once; at most three show at once. `src/components/toaster.tsx` draws them (mounted in the app shell, inside a labelled "Messages" region).
- Success and info messages close after 5 seconds (paused on hover or focus). Errors stay until closed. On a phone they sit above the bottom menu; on a wide screen, bottom right.
- Save actions (student, education, team, fees, refunds, documents, ledger, payments, objections, status) show a short success message. The offline notice shows "You are back online." when the connection returns.
- Base styles added: `scroll-padding-top` so the sticky header never covers a focused item, `text-wrap: balance` on headings and `pretty` on paragraphs, `text-size-adjust`, a 44 px touch area for buttons and tabs on touch screens (look unchanged), and high contrast (`forced-colors`) focus and border rules.

- New page starts at the top: `<html>` has `data-scroll-behavior="smooth"`, so Next.js jumps to the top on navigation instead of gliding (a glide got cut short by the page loading and left the page partway down).
- With a mouse or trackpad the browser's own page bounce is switched off (`overscroll-behavior-y: none`), so the sidebar and logo stay still; only the content springs. The sidebar list does not pass its scroll on to the page, and the sidebar uses `h-dvh`.

- Found by searching for common scroll and layout bugs: `scrollbar-gutter: stable` on `<html>` (a dialog locking the page no longer nudges it sideways), `min-h-dvh` and `dvh` heights instead of `vh` (phone browser bars), and the phone menu sheet no longer passes scroll to the page. The gutter made a few narrow spots tight, so the admission details stack label over value below 360 px, the review rows can shrink and wrap, and the district placeholder is shorter.

## Education lists and loading placeholders

- A degree's "Subject or group" is a pick list per kind of degree (`EDUCATION_SUBJECTS`: Matric groups, FSc and FA groups, BA/BSc/BS and so on, Master degrees, Diploma kinds) with an "Other" choice that opens a typing box. "Board or university" follows the kind: boards for Matric and Intermediate, universities for Bachelor and Master, both for Diploma. Changing the kind clears a choice that does not belong to the new list. What is saved is still plain text, so no database change.
- The dashboard loading page now mirrors the real page: title, buttons, storage and backup strip, money row, chart and lists, with the owner-only parts hidden for staff (the app frame carries `data-role`). The strip has its own placeholder (`StatusStripSkeleton`), so the backup status no longer pops in. All grey blocks use the same `bg-muted` colour.

## Loading placeholders (skeletons)

- Every grey block shimmers: a light band sweeps across (`.skeleton` in `globals.css`; still when the person asked for less motion).
- A loading page shows everything that never changes for real (titles, hint text, button names, search box words, filter choices, tab names, card titles, row labels, table column titles) and grey only where data goes. Table placeholders use the real row heights, so nothing moves when the data arrives; layout shift measured 0.000 on every page.
- Shared pieces: `DataTableSkeleton`, `StatTileSkeleton`, `ChipsSkeleton`, `SearchSkeleton`, `TitleSkeleton`, `StatusStripSkeleton` (`components/skeletons.tsx`), the list tables and report body (`components/list-skeletons.tsx`), the student page (`components/students/student-skeleton.tsx`), settings cards (`components/settings/settings-skeletons.tsx`) and the admission page (`components/admission/page-skeletons.tsx`). The page's own inner `Suspense` fallbacks use the same pieces as its loading page.
- Parts only the owner sees are hidden for assistants with `group-data-[role=owner]/shell:` (the app frame carries `data-role`).

## Instant feedback on filters and page changes

- Clicking a link, a filter choice, a month or year picker, or typing in a search box switches on a "page change pending" flag (`src/lib/nav-pending.ts`). Arriving at the new address switches it off (`src/components/nav-progress.tsx`, mounted in the app shell).
- While it is on: a thin bar runs along the top of the screen, the results on the list pages dim (`PendingFade`), and the filter choice you clicked shows as picked at once while the old one lets go. If the page never arrives, everything resets after 15 seconds.
- This does not make the server faster; it makes the wait visible so the click never feels ignored.

## Smooth motion for filters and lists

- Segmented switches (filter chips, payment status): a pill (`SlideIndicator`) slides and stretches to the chosen choice with the spring curve, and moves to a clicked choice before the page arrives.
- New results rise in one after another (`.results-in`, first 14 rows, 28 ms apart) whenever the address changes; the wrapper in `PendingFade` is keyed by the address.
- List search boxes fill the full width of the page content on every list page (they used to rest compact and widen on focus; that was dropped because it looked unfinished next to full-width tables and filters).
- "Details" boxes open and close by growing and shrinking (`details::details-content`, supported in current Chrome, Edge and Safari; other browsers jump as before).
- All of it is switched off for people who asked for reduced motion (the global rule in `globals.css`).

## Motion set (chosen from published micro-interaction lists)

Kept short (100 to 500 ms), movement only by transform and opacity so nothing shifts, and all of it off for reduced motion:
- Page eases in on every address change (`app/(app)/template.tsx`, `.page-in`).
- Figures count to their new value when a month or filter changes (`CountUp`; no count on first load, so no flicker).
- Stat tiles lift on hover (`.lift`, mouse only); dashboard tiles rise in one after another (`.stagger`).
- Buttons press down to 97 percent. Storage bar grows from the left. Toast success tick pops in.
- The line under the open student tab slides between tabs (`SlideIndicator variant="underline"`).
- A field marked wrong shakes once. The top bar gets a soft shadow after scrolling (scroll timeline, where supported).
- Already in place: sliding filter pill, results rising in, spring dialogs and sheets, elastic page edge, shimmer placeholders, theme icon turn, top progress bar.

- The elastic page edge now runs on a real spring (`elastic-edge.tsx`): the wheel only moves a target, and the content follows it frame by frame (firm while pulling, soft with one small overshoot on the way back). The tail of a trackpad swipe is ignored for a moment after letting go, so it cannot re-trigger a pull.

- **One loading sequence:** while the app frame resolves, `AppShellSkeleton` shows the frame (top bar, sidebar) and, in the page area, the placeholder of the page being opened: `PageAreaSkeleton` builds every route's `loading.tsx` on the server and `RouteSkeleton` (client, `usePathname`) shows the one matching the address. So the page area is never blank, and the same placeholder carries on when the page's own `loading.tsx` takes over. There is no generic page placeholder and no top level `(app)/loading.tsx` (it used to flash a dashboard shaped placeholder before every page). When adding a page with a `loading.tsx`, add its pattern to `route-skeletons.tsx`.

## Shared components

Pages are built from shared parts, never from hand-built copies. `scripts/ci-hygiene.sh` (check 9) fails the build if a copy is added.

- `Card`, `SettingsCard` (`ui/card`): every panel. Padding, raised shadow and element type are props.
- `Alert`, `InlineError` (`ui/alert`): every notice or error message (danger, warning, success, info).
- `PageHeader`: the one `<h1>` with description and actions. `BackLink` for the way back.
- `SectionHeading`: headings inside a page (`section` or `sub` size).
- `Choice` (checkbox or radio), `Input`, `Select`, `Field`: all form controls.
- `DetailRow`, `DetailList`, `DetailCard`: label and value rows.
- `EmptyState` (layouts stacked, note, bar), `IconBadge`, `Spinner`, `ConfirmRow`, `StatusPanel`, `AuditFilters`.
- Dates and times: only through `src/lib/format.ts`.
- Loading files use the same components as the real page, with grey blocks only where data goes.

Deliberate exceptions: print documents (voucher, statement, admission sheet) keep plain tables for paper; the chart's hidden data table; command palette input and file dropzone hidden input; landing page; `global-error` (outside providers); public and sign in page headings; the empty cell dash.

## Testing the database for real

`pnpm db:local-test` builds a throwaway PostgreSQL 16 from the real migrations, fills it with dummy students and payments made through the app's own functions, and runs every file in `db/tests`. It never touches Supabase. Supabase's Auth, Storage and Vault are small stand-ins (`scripts/local-db/supabase-shim.sql`) and there is no REST layer, so it proves the tables, rules and functions, not the web pages. The web pages are checked against `scripts/stand-in`, which does not run SQL.
