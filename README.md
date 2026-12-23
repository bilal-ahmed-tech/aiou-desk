# AIOU Desk

AIOU Desk is a desk for an education agent who enrols students into Allama Iqbal Open University
(AIOU) programmes. It replaces the paper register and the loose WhatsApp screenshots. The owner and
a helper use it to enrol a student in about a minute, record every payment and its date, print a
voucher or receipt, follow what AIOU is doing with each admission, and see what the business
earned.

Built with Next.js 16, React 19, Tailwind 4 and Supabase (Postgres, Auth, Storage, Vault).

**Status:** all the features below are built and checked against made up data. A separate production
Supabase project still has to be created before real students go in (see
[Going live](docs/05-running-it.md#going-live-checklist)).

## Read this first

| You want to                                     | Read                                            |
| ----------------------------------------------- | ----------------------------------------------- |
| Understand the rules of the desk in plain words | [docs/01 How it works](docs/01-how-it-works.md) |
| Learn every page and task, step by step         | [docs/02 User guide](docs/02-user-guide.md)     |
| See what happens in every "what if"             | [docs/03 Cases](docs/03-cases.md)               |
| Understand the code, database and security      | [docs/04 Technical](docs/04-technical.md)       |
| Run it, deploy it, fix problems                 | [docs/05 Running it](docs/05-running-it.md)     |
| Know what is tested and how                     | [docs/06 Testing](docs/06-testing.md)           |

## What it does

**Enrol and manage students**

- A four step enrolment: student, programme, fees, review. It saves itself as a draft, so a closed
  tab or a lost connection loses nothing.
- One student can have many admissions. The CNIC (or B-Form) identifies the person and cannot be
  entered twice.
- A student page with five tabs: Information, Admissions, Payments, Education, Documents.
- Previous education, one entry per degree, with certificate uploads.
- Documents and photos upload by drag and drop, file chooser or paste, with a preview. Photos are
  shrunk in the browser first so storage lasts.

**Fees and money**

- At enrolment you choose how much of the programme the student is paying for: the first year (two
  semesters), half the programme, or the whole programme. Anything left is added later with Add next
  year. Matric and FSc have one fee a year (Year 1 and Year 2) instead of semesters.
- Each semester has its own fee line, an AIOU fee, a discount, and an optional "pay the rest by"
  date. Extra charges are separate lines.
- A payment fills the oldest unpaid fee first. Extra money is kept as credit.
- Every payment is kept with its date, method, receipt number and balance after. Wrong payments are
  cancelled with a reason, never deleted. The owner can move a payment or record a refund.
- Commission, income, expenses and net, by month or all together.

**Papers**

- Fee voucher, payment receipt and statement. The real AIOU logo is at the top.
- You tick what to show, including a "Paid to" line and an office copy with the AIOU fee.
- Print, save as an image or PDF, or copy as a picture. A reprint says Duplicate copy.

**Work with AIOU**

- Five statuses: Advance, In process, Objection, Confirmed, Cancelled.
- Objections with notes and a resolve step. Needs check and Checked. No news from AIOU.
- A dashboard that lists exactly what needs attention today, with call and WhatsApp buttons on
  balances that are due.

**Keep it safe**

- Two roles. The assistant never sees the AIOU fee or commission, enforced in the database.
- Backups to a Google Sheet, with a status strip that shows storage left and the last backup, and a
  clear red notice when something fails. Downloads as CSV or JSON, and a student import.
- Owner recovery codes, assistant password resets, saved student logins kept in Supabase Vault.
- A change history of fees, discounts, status and payments.

**Public site**

- A landing page with animated samples, a sign in page with a way back, search and sharing
  details, and a layout that works from 280 to 2500 pixels in light and dark.

## The rules in short

- A student is a person. An admission is one programme for that person.
- Fees are entered for the first year, half the programme or the whole programme.
- A payment fills the oldest unpaid fee first.
- Money is never deleted. It is cancelled with a reason.
- Nothing optional blocks saving. Ticks only remind.
- What a student pays is not income. Commission is income. A student who leaves keeps the commission on fee lines paid in full. Each fee line counts in the month it is added, but never before AIOU confirms the admission.
- The assistant never sees the AIOU fee or commission unless the owner allows it.

```
Total fee         = student fee x semesters
Commission        = Total fee - (AIOU fee x semesters)
Student will pay  = Total fee - Discount
Agent commission  = Commission - Discount
```

## Who can do what

| Action                                                                         | Owner | Assistant               |
| ------------------------------------------------------------------------------ | ----- | ----------------------- |
| Enrol, edit students, record payments, upload files, print papers              | yes   | yes                     |
| Change status, objections, extra fees, pay by dates, other income and expenses | yes   | yes                     |
| See AIOU fee, commission and net                                               | yes   | only if Settings allows |
| Discount, cancel or move a payment, refund, confirm AIOU fees, change a CNIC   | yes   | no                      |
| Reveal or remove a saved student login                                         | yes   | no                      |
| Reports, Change history, Backup and import, Team, Settings                     | yes   | no                      |

## The pages

| Page                      | For                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------- |
| Dashboard                 | Money, storage and backup status, and what needs attention                            |
| New enrolment             | The four step form, with your drafts above it                                         |
| Students                  | Search and list. Each student has five tabs                                           |
| Admissions                | List with filters. One admission has fees, payments, objections, documents and papers |
| Payments                  | Every payment with its receipt                                                        |
| Income and expenses       | Money that is not a student's fee                                                     |
| Reports (owner)           | Yearly totals, commission breakdown, PDF and Excel                                    |
| Change history (owner)    | Who changed what and when                                                             |
| Team (owner)              | Add assistants, reset a password, turn access off                                     |
| Backup and import (owner) | Storage, Google Sheet backup, downloads, import                                       |
| Settings (owner)          | Names, days without news, commission switch, recovery codes                           |

## Run it on your computer

Needs Node 22 and pnpm.

```bash
pnpm install
cp .env.example .env.local     # fill in the Supabase values
pnpm db:migrate                # applies the migrations the database is missing (safe to repeat)
pnpm dev                       # http://localhost:3000
```

No Supabase yet? `pnpm stand-in` starts a fake one with made up students. More in
[docs/05 Running it](docs/05-running-it.md).

| Command         | What it does                               |
| --------------- | ------------------------------------------ |
| `pnpm check`    | Types, lint and unit tests                 |
| `pnpm build`    | Production build                           |
| `pnpm test:e2e` | Browser tests                              |
| `pnpm tour-e2e` | Opens every page and student tab           |
| `pnpm sweep`    | Layout check at many screen widths         |
| `pnpm a11y`     | Accessibility check                        |
| `pnpm stand-in` | A fake Supabase for layout and flow checks |

## Settings the server needs

| Variable                                                           | What it is for                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase address and public key                             |
| `NEXT_PUBLIC_SITE_URL`                                             | The public address, for share cards, the sitemap and search |
| `SUPABASE_SERVICE_ROLE_KEY`                                        | Server only. Backup, password reset, recovery codes, rate limits |
| `CRON_SECRET`                                                      | Lets the daily scheduler call `/backup/cron`               |
| `GOOGLE_SERVICE_ACCOUNT_JSON`                                      | The Google key for the sheet backup, as one line of JSON    |

Never commit `.env.local`. The full list for production, GitHub, CI and your computer is in
[docs/07 Environment variables](docs/07-environment-variables.md).

## How it is checked

Unit tests (339), SQL tests for the money and rate limit rules, browser tests, a tour of every page
and student tab, a crawl of every page in dev mode for hydration and React warnings, a sign-in and
download rate limit test, an accessibility check on 19 pages, a layout sweep from 280 to 2500 pixels in light and dark,
photo shrinking and drafts tests, and a dependency audit. `.github/workflows/ci.yml` runs them on
every push to `main` and `integration/all-features`. One job, **Checks passed**, is the gate.
Details and honest limits are in [docs/06 Testing](docs/06-testing.md).

## Where things are in the code

```
src/app/        pages and routes          src/lib/        rules and data loading
src/components/ parts of each screen      src/data/       programmes, districts, labels
db/migrations/  the whole database        db/tests/       SQL tests (rolled back)
scripts/        stand-in, sweep, a11y     e2e/ tests/     browser and unit tests
public/brand/   logos                     public/images/  landing pictures
```

## Not built yet

- Making already stored photos smaller (only new uploads are shrunk).
- One click restore from the backup sheet.
- Eligibility warnings, course by course tracking, AIOU challan cancellation and refund tracking,
  WhatsApp templates, referral payouts.
