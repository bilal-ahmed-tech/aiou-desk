# 06 Testing

What is checked, how to run it, and what each check can and cannot prove.

## The checks

| Check                 | Command                                | What it proves                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repository rules      | `bash scripts/ci-hygiene.sh`           | One Node version everywhere, migrations numbered without gaps, no committed secrets                                                                                                                                                                                                                                                                                                                                |
| Known vulnerabilities | `pnpm audit --prod --audit-level=high` | Nothing high or critical in what ships                                                                                                                                                                                                                                                                                                                                                                             |
| Types                 | `pnpm typecheck`                       | The code fits together                                                                                                                                                                                                                                                                                                                                                                                             |
| Lint                  | `pnpm lint`                            | Code rules, including accessibility rules                                                                                                                                                                                                                                                                                                                                                                          |
| Unit tests            | `pnpm test`                            | 339 tests in 33 files: environment settings, rate limits, money rules, voucher rules, due dates, drafts (cleaning, saving, retry), image shrinking, backup and status wording, import, identity and CNIC rules, security guards, navigation, pagination, friendly wording                                                                                                                                                                             |
| Database tests        | `db/tests/*.sql`                       | Run by hand in the SQL editor. They roll themselves back. `money_flow.sql`, `commission_months.sql` (whole and half programme, commission by month), `annual_and_leaving.sql` (Matric and FSc years, a student who leaves). All the SQL tests now find the first active owner themselves, so they run as pasted and `full_flow.sql`: enrolment, payments, spill over, credit, discounts, pay by dates, cancelling, refunds, moves, objections, needs check, who may do what. `objections.sql`, `education.sql`, `drafts.sql`, `rate_limits.sql` for those areas, `edit_admission.sql` (fix an admission), `followups_documents.sql` (follow-ups, remove a document)                                                                                                            |
| Production build      | `pnpm build`                           | The app builds the way it is deployed                                                                                                                                                                                                                                                                                                                                                                              |
| Browser tests         | `pnpm test:e2e`                        | Public: the home page and the way to sign in, redirect to sign in from any app page, a signed out visitor cannot download a report, security headers, skip link and landmarks, one plain message for a wrong password. Signed in (`journey.spec.ts`): enrol for one year, pay in parts, add the next year. This one runs only when `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD` are set, against a throwaway project |
| Page tour             | `pnpm tour-e2e`                        | Opens every main page and all five student tabs, checks the Payments numbers, that the real AIOU logo loads on the voucher, and that nothing logs a console error                                                                                                                                                                                                                                                  |
| Drafts                | `pnpm drafts-e2e`                      | Real browser: saving, continuing, deleting and conflicts                                                                                                                                                                                                                                                                                                                                                           |
| Photo shrinking       | `pnpm compress-e2e`                    | Real browser: a large photo is shrunk, a PDF is not                                                                                                                                                                                                                                                                                                                                                                |
| Rate limits           | `pnpm rate-limit-e2e`                  | Real browser: six wrong sign-ins are answered normally and the seventh is refused with a wait; another email and the owner are not affected; the eleventh download is refused with 429 and Retry-After |
| Dev-mode errors       | `pnpm dev-errors`                      | Against `next dev`: every page, light and dark, phone and desktop width, with no console error or warning, hydration mismatch, uncaught error, failed request or error overlay. Production builds hide these, so this runs in dev mode on purpose |
| Accessibility         | `pnpm a11y`                            | axe finds nothing on 19 pages, at phone and desktop width, light and dark                                                                                                                                                                                                                                                                                                                                          |
| Layout sweep          | `pnpm sweep`                           | Sideways scroll, text or buttons cut off by their own box, overlaps, broken pictures, console errors, at widths from 280 to 2500 px, light and dark, with thousands of made up rows                                                                                                                                                                                                                                |

## The layout sweep

`pnpm sweep` signs in, opens each page and dialog at each width, and fails on:

- sideways page scroll,
- text or controls sticking out of their box or hidden by it (`cut-off-by-box`),
- controls that are too small to touch,
- overlapping content,
- images that fail to load,
- console errors.

Options: `--pages a,b` limits pages, `--widths 280,390` limits widths, `--mode quick|full` (full
adds dark mode), `--shots all|fail|none`, `--out folder`. A full run is about 1,700 screens and
takes roughly twenty minutes, so run it in the background. The report is `report.md` in the output
folder, with pictures under `shots/<theme>/<page>/<width>.jpg`.

The sweep only finds what it is taught to look for. A person still has to look at the pictures. A
bug that the sweep missed (clipped buttons, unreadable dark mode text) was found by looking.

## The stand-in backend

`pnpm stand-in` is a small fake Supabase with made up students, payments and files, so the signed
in screens can be exercised without real data. Switches for odd situations: `MOCK_ROLE=owner|
assistant|none|off`, `MOCK_BACKUP=ok|failed|late|none|waiting`, `MOCK_STORAGE=low|warn|full|empty`,
and `ROWS=60` for the amount of data.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and `integration/all-features`, and on
pull requests. Jobs: Repository rules, Types, Lint, Unit tests, Production build, Real browser,
made-up data, and Dev-mode errors. The browser job starts the stand-in and the built app, then runs public pages, the
page tour, drafts, rate limits, photo shrinking, accessibility and the layout check at phone, tablet and desktop
widths. The dev-mode job runs `next dev` and `pnpm dev-errors`. Ports, keys and row counts come from the
variables listed in `05 Running it`. It keeps the layout report if something fails. One last job, **Checks passed**, is the one
to require before merging.

## Where the numbers come from

Every check script reads its addresses and sign-in from `scripts/config.mjs`, which reads
`BASE_URL`, `MOCK_URL`, `MOCK_PORT`, `SWEEP_EMAIL` and `SWEEP_PASSWORD`. The SQL tests look up the
first active owner and assistant in `public.profiles` themselves, and say so plainly if there is none.
Nothing is hard-coded to one person's computer, project or user id.

## Honest limits

- The signed in screens have been exercised against the stand-in. The database functions have been
  exercised against the development Supabase project through the SQL tests. The two have not been
  run together as one signed in session against a real project.
- Google Sheets sync needs a real Google account and sheet. The PDF report and device printing need
  a real device to confirm fully.
- The stand-in uses made up data and a simplified version of the database rules. It is for layout
  and flow, not for proving money rules. The unit tests and SQL tests prove those.
- The rate limit counter has been exercised for real only through its SQL test on the development
  database. The sign-in and download limits were driven through the real app against the stand-in,
  whose counter follows the same rules. Whether Vercel passes the visitor's address in `x-real-ip`
  as expected has to be confirmed on the live site.
- Automated accessibility checks find about a third of real problems. Keyboard and screen reader
  use still need a person now and then.

## Layout shift on filter pages

`node scripts/filter-shift.mjs` (app and stand-in running, see above) opens Admissions, Students, Payments and Income and expenses at 13 widths from 280 to 2500, presses every filter option, types in the search box and clears it, and records the heading, the count line, the search box and every filter row on every frame. It fails when any of them moves or changes size, or when the page scrolls sideways. `--pages admissions` limits it, `--shots DIR` saves a picture per page and width. The count line under each heading is kept to one line with a fixed minimum height, and the heading block has a fixed width, so text such as "12 admissions match." can no longer move anything.

## Smooth pop-ups on phones

`node scripts/popup-smooth.mjs` (app and stand-in running) emulates an iPhone with the processor slowed 4 times, opens and closes a dialog and a drop-down list six times each, and records the time between frames. It fails on any frame over 34 ms after the first open (which builds the dialog once and is reported separately), when a list moves after its first visible frame, or when the dark layer and the dialog are removed more than 60 ms apart. What made it hitch: blurred layers (the dialog backdrop and the two phone bars) repaint every frame, and a list that aligned itself over its button jumped after opening. Blur is gone on phones, lists open below the button, popups are promoted to their own layer while they animate, and taps no longer wait for a double-tap check.

`node scripts/popup-layout.mjs` checks the other half: that the page does not move at all while a dialog opens and closes. At seven widths from 360 to 2500 px (desktop ones with visible scrollbars, where locking the page's scrolling can make it jump sideways) it records every frame and fails on any change over half a pixel in scroll position, page width, content width, the title position or the right edge of the header. Note that the browser's reported viewport width does change by the scrollbar's width while a dialog is open; the page layout does not, because the dialog library keeps that space reserved. Do not add a compensation for it: it was tried and made content shift by 5 px.

## Pages that fill in as data arrives

`node scripts/stream-check.mjs` (app and stand-in running) slows every data request of the stand-in by 1.5 seconds (`/__control/delay/<ms>`, 0 turns it off), opens each signed-in page, and prints when the page title appeared, when the last grey placeholder went away, and how far the page moved while filling in (the browser's layout shift score; under 0.1 is good and the line says MOVED over it). The title shows after the sign-in lookup, which is the first delayed request, and the data about one delay later. If both times were close together, the page would be waiting for all its data before showing anything.

`node scripts/button-shift.mjs` slows the stand-in's data, opens ten pages at 360, 768 and 1280 px, writes down where every button and link is the moment the title shows, waits until everything has loaded and reports each one that moved by more than a pixel. A notice that opens above (the AIOU last dates) slides everything below it down by one amount; that is reported as "glided", not as a jump. It fails if any other button moved.

## Speed test

`node scripts/speed-test.mjs --label <name> --profiles wifi,4g,slow4g,3g --db-delay 80` signs in, opens every signed-in page from an empty browser cache under each connection (Fast Wi-Fi, good 4G, slow 4G on a mid phone with the processor slowed 4 times, 3G on a mid phone), and again with the cache warm on the faster ones. For each load it records the server answer time, first paint, when the page title showed, the largest paint, when the last placeholder went away, kilobytes downloaded, requests and layout shift (median of three on the fast profiles). Start the stand-in with `ROWS=0`, `ROWS=60` or `ROWS=1500` for the amount of data, give each run its own `--label`, then `node scripts/speed-test.mjs --report` writes one table to `/tmp/rc/speed/report.md`.

The stand-in cannot tell you how fast the real database is: its answers are ready-made, and every list is one page of 10 to 25 rows whatever the total. The database side is timed separately, by running the pages' queries inside a transaction that creates 1,500 students with admissions and payments and ends in a deliberate error (nothing is kept). The slowest at 1,500 admissions were the AIOU fees list on the dashboard (about 0.7 s), the admissions list (about 0.4 s) and the balances list (about 0.2 s), because their views add up every admission before showing the first 20.
