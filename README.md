# AIOU Desk

AIOU Desk is a desk for an education agent who enrols students into Allama Iqbal Open University
(AIOU) programmes. It replaces the paper register and the loose WhatsApp screenshots. One teacher
(the **owner**) and a helper (the **assistant**) use it to enrol a student in about a minute, record
every payment and its date, print a voucher or receipt, follow what AIOU is doing with each
admission, and see what the business earned.

This file explains what the software does and why, in plain words first, then how to run and
check it. If you only read one part, read [The rules in plain English](#the-rules-in-plain-english).

Built with Next.js 16, React 19, Tailwind 4 and Supabase (Postgres, Auth, Storage, Vault).

---

## Contents

1. [The rules in plain English](#the-rules-in-plain-english)
2. [Who can do what](#who-can-do-what)
3. [Money: fees, commission, payments, balances](#money-fees-commission-payments-balances)
4. [An admission from start to finish](#an-admission-from-start-to-finish)
5. [Things that go wrong, and what the app does](#things-that-go-wrong-and-what-the-app-does)
6. [Vouchers, receipts and statements](#vouchers-receipts-and-statements)
7. [The pages](#the-pages)
8. [Uploads and picture compression](#uploads-and-picture-compression)
9. [Storage and backup status](#storage-and-backup-status)
10. [Passwords and sign in](#passwords-and-sign-in)
11. [Unfinished enrolments (drafts)](#unfinished-enrolments-drafts)
12. [Security](#security)
13. [Search engines, sharing and accessibility](#search-engines-sharing-and-accessibility)
14. [Brand and pictures](#brand-and-pictures)
15. [Run it on your computer](#run-it-on-your-computer)
16. [Settings the server needs](#settings-the-server-needs)
17. [How it is tested](#how-it-is-tested)
18. [Deploying and running it](#deploying-and-running-it)
19. [If something looks wrong](#if-something-looks-wrong)
20. [Where things are in the code](#where-things-are-in-the-code)
21. [Not built yet](#not-built-yet)

---

## The rules in plain English

- **A student is a person. An admission is one programme for that person.** One student can have
  more than one admission over the years. The CNIC (or B-Form for under 18) identifies the
  student. The same CNIC cannot be entered twice: the app offers to open the existing student.
- **Only the first year of fees is entered at enrolment.** A year is two semesters. The next
  year's fees are added later, when that year is near. A four semester programme therefore starts
  with two fee lines, and a later "Add next year" adds the next two.
- **Every semester is its own fee line.** It has a student fee, an AIOU fee, and optionally a
  "pay the rest by" date. Extra charges (late fee, reappear, exam centre change, rechecking, name
  correction) are added as separate lines.
- **A payment fills the oldest unpaid fee first.** If it is more than that fee, the rest flows to
  the next one. If it is more than everything owed, the extra is kept as credit and used when the
  next year is added.
- **Money is never deleted.** A wrong payment is cancelled with a reason (owner only). It stays on
  record, marked cancelled, and the fees it had paid open again.
- **Nothing is blocked because something optional is missing.** A student can be saved without a
  photo, a father's CNIC or any document. A tick row on the student page only reminds.
- **The student's money and the agent's income are different things.** What a student pays is not
  income. Income is commission: what the student pays minus what goes to AIOU.
- **The assistant never sees the AIOU fee or commission** unless the owner switches that on.
  This is enforced in the database, not only by hiding buttons.

## Who can do what

| Action                                                                     | Owner | Assistant                              |
| -------------------------------------------------------------------------- | ----- | -------------------------------------- |
| Enrol a student, edit details, record payments, upload documents and proof | yes   | yes                                    |
| Print vouchers, receipts, statements                                       | yes   | yes                                    |
| Change admission status, add and resolve objections, add extra fees        | yes   | yes                                    |
| Set or clear a "pay the rest by" date                                      | yes   | yes                                    |
| Add other income and expenses                                              | yes   | yes                                    |
| See AIOU fee, commission and net                                           | yes   | no (unless Settings allows commission) |
| Give a discount, cancel a payment, record a refund                         | yes   | no                                     |
| Mark the AIOU fee as paid, confirm AIOU fees from the dashboard            | yes   | no                                     |
| Change a student's CNIC                                                    | yes   | no (sees it, cannot edit)              |
| Reveal or remove a saved student login                                     | yes   | no                                     |
| Reports and exports, Backup and storage, Team, Settings                    | yes   | no                                     |

## Money: fees, commission, payments, balances

All amounts are whole rupees. The formulas live in one place in the database.

```
Total fee         = student fee x semesters
AIOU total        = AIOU fee x semesters
Commission        = Total fee - AIOU total
Discount          = fixed amount, or a percent of Total fee (rounded to the rupee)
Student will pay  = Total fee - Discount
Agent commission  = Commission - Discount
```

The whole discount comes out of the agent's commission. Example: student fee 85,000, AIOU fee
80,000, discount 2,000. The student pays 83,000 and the agent keeps 3,000. If a discount is bigger
than the commission the form warns in red ("Discount is more than your commission by Rs X") but
still saves. The discount comes off semester 1 first.

**Commission is counted when AIOU confirms the admission.** The dashboard shows commission earned,
money collected, and money still to collect side by side. Net is commission earned plus other
income minus expenses.

**Payment methods:** cash, bank transfer, Easypaisa, JazzCash, "paid AIOU challan (student)" and
other. If the student paid the AIOU challan himself, record it with that method and attach his
screenshot. It counts toward what the student has paid and marks that part of the AIOU fee as
paid, but it is not money the agent received, so it does not appear under "Collected".

**Receipts** are numbered in order (RCP-0001, RCP-0002 and so on). Each payment has its own receipt
page with a print count.

**Pay the rest by.** Any team member can set, change or clear a date on a fee that still has
something to pay. A past date, a date more than two years away, and a date on a fully paid fee
are refused. A fee counts as late once its date arrives. The dashboard "Balances due" line shows
how much is late and since when, and the longest late is listed first. The voucher prints
"Pay the rest by <date>" under any fee with something left.

## An admission from start to finish

The worked example: Ayesha joins a 4 semester programme and pays in parts.

1. **Enrol.** Four steps: student, programme and session, fees, review. Fees: semester 1 is 8,000
   and semester 2 is 8,000. Only these two are asked for. Saving creates the student, the
   admission and two fee lines. Status: Advance or In process.
2. **First payment, in part.** She pays 5,000 cash. It lands on semester 1: paid 5,000, 3,000
   still to pay. The fee is shown as "paid in part".
3. **Second payment spills over.** She pays 6,000. 3,000 finishes semester 1 and 3,000 goes to
   semester 2, which now has 5,000 left.
4. **Overpayment.** She pays 7,000 when 5,000 is left. 5,000 finishes semester 2 and 2,000 is kept
   as credit.
5. **Next year.** Before the next session the dashboard lists her under "Next year's fee not
   entered". "Add next year" takes two new fees, and the credit is used on save. When every year
   is entered, the action disappears. It is refused on a cancelled admission.
6. **Voucher.** The agent prints a voucher with the AIOU logo at the top, choosing which parts
   to show.
7. **AIOU.** The admission status moves along as AIOU responds (see below).

**Statuses (five):**

| Status     | Meaning                                                  |
| ---------- | -------------------------------------------------------- |
| Advance    | Added to an upcoming batch before it opens               |
| In process | Collecting details or sending to AIOU                    |
| Objection  | AIOU raised a problem                                    |
| Confirmed  | AIOU confirmed. Commission now counts                    |
| Cancelled  | AIOU rejected, or the student left. A reason is required |

**Objections.** Add a dated note ("short fee", "certificate missing"). Resolve it later. An
objection that stays open is listed on the dashboard, so it cannot be forgotten. If AIOU wants
extra money, add an extra fee.

**Needs check and Checked.** On a Confirmed admission the owner can flag "needs check". Someone
allowed to check marks it checked, and the app records who and when. The word "Verified" is
avoided because AIOU uses it to mean confirmed.

**Cancelling** needs a reason (rejected by AIOU, student left, changed programme, other). Money
already paid stays on record. The owner can record a refund against a payment. Unpaid semesters
stop counting. Cancelling and reopening are both logged.

## Things that go wrong, and what the app does

| Situation                                 | What happens                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| Student pays in parts                     | Each payment is its own line with date and balance after                              |
| Payment larger than the oldest fee        | Fills fees oldest first, the rest is credit                                           |
| Student pays before the batch opens       | Status Advance, payment recorded, not counted as income                               |
| Next semester starts                      | Dashboard shows it due, the fee line is checked, then collected                       |
| AIOU changes its fee                      | Edit that semester's line                                                             |
| Discount agreed later                     | Owner edits, balance recalculates, change is in the audit log                         |
| Wrong payment recorded                    | Owner cancels it with a reason and enters it again                                    |
| AIOU objection                            | Objection note, extra fee if money is asked                                           |
| AIOU says nothing for 21 days (a setting) | Listed under "No news from AIOU"                                                      |
| AIOU rejects, or student leaves           | Cancelled with a reason, refund recorded if money goes back                           |
| Student changes programme                 | Cancel the old admission (changed programme), add a new one, owner can move a payment |
| Student stops paying midway               | Mark Cancelled                                                                        |
| Same CNIC twice                           | Refused, offers the existing student                                                  |
| No father CNIC or photo yet               | Saves anyway, the tick row shows what is missing                                      |
| Under 18                                  | B-Form goes in the same field                                                         |
| Two people edit one student               | The second save is refused and asks to reload (a version check)                       |
| Voucher printed, then something changes   | The old print stays as it was, a new one shows the change                             |
| Fifth semester on a 4 semester programme  | Refused                                                                               |
| First enrolment with 3 or more semesters  | Refused (only the first year is entered)                                              |
| Backup fails                              | Red notice on the dashboard and Backup page                                           |
| Storage nearly full                       | Amber then red notice on the dashboard and Backup page                                |

## Vouchers, receipts and statements

Three prints from the admission page: a **receipt** (one payment), a **statement** (everything)
and a **fee voucher** (what is due). Each can be printed, saved as an image or saved as a PDF, and
the image can be copied to the clipboard.

- The **AIOU university logo** is at the top. No agency name is printed.
- The agent ticks what to show: student, programme, fees, only pending fees, payments, totals,
  date, and an optional "Paid to" line (the default name is set in Settings). Only ticked parts
  print.
- Every payment has its own line: date, receipt number, method, amount, balance after. A payment
  with a screenshot says "Proof attached".
- The word **installment** is printed only when a semester was paid in parts. A semester paid by
  one payment is printed without it.
- A voucher or receipt printed again says **Duplicate copy**. The printed version is saved as it
  was.
- Cancelled payments never appear.
- The student copy never shows the AIOU fee or commission. The office copy can.

## The pages

| Page          | What it is for                                                                                                                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard     | Money this month or all months, the status strip (storage and backup), and lists that need attention: objections, confirmed and waiting for check, no news from AIOU, balances due, advance students whose batch opens soon, next year's fee not entered |
| Enrol student | The four step form, with your drafts listed above it                                                                                                                                                                                                     |
| Students      | Search and list. A student page has three tabs: Information, Admissions, Documents                                                                                                                                                                       |
| Admissions    | List with filters. An admission page shows fees, payments, objections, documents, status, voucher builder and payment proof                                                                                                                              |
| Payments      | Every payment, with receipts                                                                                                                                                                                                                             |
| Ledger        | Other income and expenses                                                                                                                                                                                                                                |
| Reports       | Yearly totals, commission breakdown, PDF download and a CSV that opens in Excel (owner)                                                                                                                                                                  |
| Backup        | Storage bar, backup status, Sync now, Google Sheet setup, downloads and import (owner)                                                                                                                                                                   |
| Team          | Assistants, reset a password, turn an account off (owner)                                                                                                                                                                                                |
| Settings      | Business details, "Paid to" name, assistant can see commission, no news days, recovery codes (owner)                                                                                                                                                     |
| Audit         | Who changed fees, discounts, status and payments                                                                                                                                                                                                         |

Every list that can grow long is paged. Every list that can be searched has a search box and
filters where they help.

## Uploads and picture compression

Student documents and payment proof go to private Supabase Storage buckets. Allowed files:
JPG, PNG, WebP and PDF. The app checks the real type of the file, not just its name. Files open
through a link that works for 60 seconds.

**Photos are made smaller in the browser before they are sent**, so storage lasts. This works like
the way video sites shrink a file, but it is gentle:

- Only photos (JPG, PNG, WebP) are changed. PDFs and CSV files are never touched.
- The longer side is kept to 2000 pixels, which is still sharp enough to read a CNIC. The picture
  is saved as WebP at quality 0.8.
- A photo under 150 KB is left alone. If the shrunk copy is not at least 5% smaller, the original
  is kept.
- The smaller picture replaces the original. The agent sees a note: "Photo made smaller: 1.9 MB to
  283 KB."
- A photo can be up to 25 MB before shrinking. After shrinking the 5 MB storage limit still
  applies.
- Phone photos keep the right way up (the camera's rotation is respected).
- It never blocks an upload: if anything fails, the original is sent.
- **Files that are already stored are not changed.** Only new uploads are shrunk.

Uploads accept **drag and drop, the file chooser and paste** (Ctrl+V or Cmd+V) in every upload
box, with a preview. Stored documents can be previewed and downloaded.

## Storage and backup status

The dashboard (owner) and the Backup page show a **status strip** with two cells.

**Storage.** A bar showing how much of the storage allowance is used, in words and numbers:
"312 MB of 1 GB used, 712 MB left, 412 files, database 38 MB". The allowance is set on the Backup
page (default 1 GB, set it to match your Supabase plan). The bar is blue under 80%, amber from
80% ("Storage is getting full. Plan to free space or move to a bigger plan") and red from 95%
("Storage is almost full. New uploads may fail soon"). The words repeat the colour, so nobody
depends on colour alone.

**Backup.** One of these, always with the time of the last good copy:

| State                     | Shown as                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Last backup worked        | "Last backup 6 hours ago" with the exact time (Pakistan time)                                                                                             |
| Last backup failed        | "The last backup failed", the reason in plain words, the last good copy time, a "Try again" button. This is also announced to screen readers              |
| Late                      | "The backup is late: the last copy was 6 days ago, but it should run every day" with a "Copy now" button. Late means more than twice the chosen frequency |
| First backup not done yet | "Waiting for the first backup" with "Copy now"                                                                                                            |
| No Google Sheet set up    | "No Google Sheet copy set up" with "Set up backup"                                                                                                        |

**How backup works.** The owner picks a Google Sheet and how often to copy into it (off, hourly,
daily or weekly). "Sync now" copies at once. A scheduler calls `/backup/cron` every hour and the
app only copies when one is due. Passwords are never copied. Photos and documents stay in
Supabase Storage and the sheet keeps only their names. The sheet is a readable safety copy, not a
one click restore.

**Downloads and import.** Each table can be downloaded as CSV or JSON. The CSV export guards
against spreadsheet formulas. The owner can import students from a CSV: bad lines are listed and
skipped, an existing CNIC is skipped and never changed, and a file holds up to 500 students.

## Passwords and sign in

- **Reset an assistant's password.** On the Team page the owner resets it. A temporary password is
  shown once. It works for 24 hours, all of that person's sessions end, and they must choose their
  own password at sign in before doing anything else.
- **Change your own password** from the menu. Your other sessions end.
- **Owner forgot the password.** In Settings the owner makes 8 single use recovery codes (the
  current password is asked first). `/forgot-password` takes the owner email, one code and a new
  password. Five wrong tries lock that email for 15 minutes. Making a new set cancels the old one.
- **Last resort.** Set a new password for any user in the Supabase dashboard under
  Authentication, then Users.
- **Saved student logins** (AIOU LMS and CMS passwords) live in Supabase Vault. Only the owner can
  reveal or remove them.
- **A signed in person with no role, or whose account is turned off,** sees a clear page that says
  which, with what to do next and a Sign out button. A signed out visitor goes to the sign in
  page.

## Unfinished enrolments (drafts)

- A half filled enrolment saves itself on the server a moment after typing stops, under the
  person's own name. Nobody else sees it, not even the owner. It is kept 30 days after the last
  change, and a person can keep up to 20.
- **Passwords, the student photo and attached files are never saved in a draft.** The app removes
  them before sending, the server removes them again and the database refuses them.
- An untouched form makes no draft. Several drafts can exist at once, each with Continue and
  Delete. "Start another enrolment" opens a blank form and leaves the other draft alone.
- Refreshing or closing the tab keeps the draft. If the connection drops, the typing stays on
  screen with a clear message and the save retries after 3 seconds, 10 seconds, then every 30.
- If the same draft is changed in another tab or device, saving pauses and the person chooses:
  load the newer copy, or keep this one as a new draft. Nothing is overwritten.
- A finished enrolment deletes its draft. Old versions of the app kept drafts in the browser;
  those are wiped when the sign in page or the enrolment form opens.

## Security

- Every server action and route checks who is calling. The database enforces the roles again with
  row level security, so a mistake in the app cannot expose another person's data.
- `/api/health`, the sign in and recovery pages, the public landing page and the scheduler's
  `/backup/cron` (which needs `CRON_SECRET`) are the only open routes. Search engine files
  (`robots.txt`, `sitemap.xml`, `manifest.webmanifest` and the share picture) are open too.
- Money records are cancelled, never deleted. Fee, discount, status and payment changes are in the
  audit log.
- Security headers are set on every page. Uploaded files are private.
- Passwords for student logins are in Vault. Draft data never holds secrets.
- Turn on **leaked password protection** in Supabase under Authentication.

## Search engines, sharing and accessibility

- **Search.** The landing page has a title, description, canonical address and structured data.
  Private pages tell search engines not to list them. `robots.txt` blocks the private paths and
  points to `sitemap.xml`, which lists the public pages. Set `NEXT_PUBLIC_SITE_URL` to the real
  address so these use it.
- **Sharing.** A link to the site shows a proper card (title, description and a generated picture)
  in WhatsApp, Facebook and similar apps. There is a web manifest and a theme colour.
- **Accessibility.** The target is WCAG 2.2 AA. `pnpm a11y` runs an automated check (axe) on 19
  pages at phone and desktop width, in light and dark, and fails if it finds anything. Colour is
  never the only signal. Controls work from the keyboard. Dialogs trap and return focus. Touch
  targets are big enough. Reduced motion is respected.
- **Layout.** `pnpm sweep` opens every page at many widths from 280 to 2500 pixels and reports
  anything that breaks.

## Brand and pictures

- The **AIOU Desk logo** (the app) is `src/components/brand/desk-logo.tsx`, with the files in
  `public/brand/` and the browser tab icon in `src/app/icon.svg`. It turns white in dark mode.
- The **university logo** for vouchers, receipts and statements is a separate file,
  `public/brand/aiou-logo.svg`. Replace it with the real AIOU logo and keep the name.
- Pictures on the landing and sign in pages are slots. Until a file exists the page shows a framed
  box that says what the picture should be. The names and sizes are in `public/images/README.md`.

## Run it on your computer

Needs Node 22 (`.nvmrc`) and pnpm.

```bash
pnpm install
cp .env.example .env.local      # then fill in the Supabase values
pnpm dev                        # http://localhost:3000
```

| Command              | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `pnpm check`         | Types, lint and unit tests                                          |
| `pnpm build`         | Production build                                                    |
| `pnpm db:migrate`    | Applies the SQL in `db/migrations/` in order                        |
| `pnpm seed -- --yes` | Adds demo students through the app's own database functions         |
| `pnpm test:e2e`      | Browser tests in `e2e/` (use a disposable Supabase project)         |
| `pnpm sweep`         | Layout check at many screen widths                                  |
| `pnpm a11y`          | Accessibility check with axe                                        |
| `pnpm compress-e2e`  | Real browser test of photo shrinking in the upload box              |
| `pnpm drafts-e2e`    | Real browser test of enrolment drafts                               |
| `pnpm stand-in`      | A fake Supabase for layout and flow checks. No real data is touched |

## Settings the server needs

Copy `.env.example` to `.env.local`. All of these are secrets except the first three: never commit
them.

| Variable                                                           | What it is for                                                                      |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase address and public key (safe for the browser)                              |
| `NEXT_PUBLIC_SITE_URL`                                             | The public address, for share cards, sitemap and search                             |
| `SUPABASE_SERVICE_ROLE_KEY`                                        | Server only. Needed by the scheduled backup, password reset and recovery codes      |
| `CRON_SECRET`                                                      | A long random string. The scheduler sends it to `/backup/cron`                      |
| `GOOGLE_SERVICE_ACCOUNT_JSON`                                      | The service account key as one line of JSON. Share your Google Sheet with its email |
| `SEED_EMAIL`, `SEED_PASSWORD`                                      | Only for `pnpm seed`                                                                |
| `E2E_OWNER_EMAIL`, `E2E_OWNER_PASSWORD`                            | Only for `pnpm test:e2e`                                                            |
| `SWEEP_EMAIL`, `SWEEP_PASSWORD`                                    | Only for `pnpm sweep` against the real app                                          |

Without the service role key, Google credentials or cron secret, the related screens still work
and say plainly what is missing.

## How it is tested

| Layer                                                              | What it checks                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests (`tests/unit`, `pnpm test`)                             | Money rules, voucher rules, draft cleaning and retry, image shrinking, backup and storage status wording, security guards                                                                                                                                |
| Database tests (`db/tests/*.sql`)                                  | Run by hand in the Supabase SQL editor. They roll themselves back. `money_flow.sql` and `full_flow.sql` cover enrolment, payments, discounts, pay by dates, cancelling, refunds, objections, needs check and who may do what. `drafts.sql` covers drafts |
| Browser tests (`e2e/`, `pnpm test:e2e`)                            | The public pages and the signed in journey                                                                                                                                                                                                               |
| Layout sweep (`pnpm sweep`)                                        | Sideways scroll, clipped text, overlaps, broken pictures, console errors, at many widths, with thousands of made up rows                                                                                                                                 |
| Accessibility (`pnpm a11y`)                                        | axe on 19 pages, two widths, two themes                                                                                                                                                                                                                  |
| Upload shrinking (`pnpm compress-e2e`), drafts (`pnpm drafts-e2e`) | Real browser flows                                                                                                                                                                                                                                       |

`.github/workflows/ci.yml` runs on every push to `main` and `integration/all-features`: repo checks,
types, lint, unit tests, a production build, and a browser job that starts the stand-in and the
built app, then runs the browser tests and the layout check at phone, tablet and desktop widths.
One job, **Checks passed**, is the gate. More in [docs/testing.md](docs/testing.md).

Honest limits: the signed in screens have been exercised against the stand-in backend, and the
database functions against the real project. The Google Sheets sync and the PDF receipt need a
real Google account and a real device to confirm fully.

## Deploying and running it

1. Set the variables from `.env.example` in Vercel.
2. Run `pnpm db:migrate` against the Supabase project, or apply `db/migrations/` in order.
3. `vercel.json` runs the Google Sheets backup every hour. The app copies only when the
   frequency chosen on the Backup page is due.
4. Turn on leaked password protection in Supabase.
5. Set the storage allowance on the Backup page to match your plan.
6. Replace `public/brand/aiou-logo.svg` with the real university logo.

## If something looks wrong

| You see                                         | Likely cause                                                                 | What to do                                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| "The last backup failed", sheet not shared      | The Google Sheet is not shared with the service account email                | Share it with that email as editor, then "Try again"                                    |
| "The backup is late"                            | The scheduler is not calling `/backup/cron`, or `CRON_SECRET` does not match | Check the Vercel cron and the secret, then "Copy now"                                   |
| "Storage is almost full"                        | Documents and proof have used the allowance                                  | Delete old files, or move to a bigger plan, then raise the allowance on the Backup page |
| Reset and recovery pages say the key is missing | `SUPABASE_SERVICE_ROLE_KEY` is not set                                       | Set it on the server                                                                    |
| "This account has no role" or "turned off"      | The account has no profile, or the owner turned it off                       | The owner fixes it on the Team page                                                     |
| A photo will not upload                         | Wrong type, over 25 MB, or still over 5 MB after shrinking                   | Use JPG, PNG, WebP or PDF and a smaller picture                                         |
| A student cannot be saved: CNIC exists          | The student already exists                                                   | Open the existing student                                                               |
| "Changed, reload" on save                       | Someone else saved first                                                     | Reload and re-apply                                                                     |

## Where things are in the code

- `src/app/(app)/`: the signed in pages. `src/app/login`, `src/app/forgot-password`,
  `src/app/change-password`, `src/app/page.tsx`: public pages. `src/app/no-access`: for a signed
  in person with no role or a turned off account.
- `src/lib/`: money rules, data loading, status wording and helpers. `src/components/`: the parts
  of each screen.
- `db/migrations/`: the whole database, in order (tracked in `public.app_migrations`).
  `db/tests/*.sql`: database tests, run by hand.
- `scripts/`: the stand-in backend, layout sweep, accessibility check, seed and migrate scripts.
- `docs/system-design.md`: the original plan. `docs/user-journey.md`, `docs/cases.md` and
  `docs/testing.md`: the journey, the cases handled and how testing works.

## Not built yet

- Making existing stored photos smaller (only new uploads are shrunk).
- Creating users from the Team page (users are created in Supabase Authentication).
- A one click restore from the backup sheet.
- Qualification records and eligibility warnings, course by course tracking, AIOU challan
  cancellation and refund tracking, WhatsApp templates, referral payouts.
