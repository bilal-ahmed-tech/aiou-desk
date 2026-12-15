# Cases the software handles

## Fees and payments
| Case | Behaviour |
|---|---|
| First year only at enrolment | 1 or 2 semesters accepted; 3 or more is refused |
| Part payment of a semester | Fee shows paid and remaining |
| Payment larger than the oldest fee | Fills fees oldest first |
| Overpayment | Kept as credit, used when next year is added |
| Discount | Owner only, comes off semester 1 first |
| Void a payment | Owner only, fees re-open |
| Payment direct to AIOU | Recorded with that method |
| Extra fee | Added as its own line |
| Fifth semester on a 4-semester programme | Refused |
| Add next year when all years entered | Refused |
| Add next year to a cancelled admission | Refused |

## Admission
Status changes, cancel with reason, objections (add and resolve), "needs check" and checked, documents upload, credentials, refunds, voucher snapshots.

## Students
Search, profile with all admissions, edit with a version check so two people cannot overwrite each other. Only the owner can change a CNIC (a database rule, logged in the audit log); an assistant sees the CNIC but cannot edit it. A duplicate CNIC is refused. The student page has three tabs: Information, Admissions and Documents.

## Roles
| Action | Owner | Assistant |
|---|---|---|
| See AIOU fee, commission, net | yes | no |
| Discount, void, refund, confirm AIOU fee | yes | no |
| Reveal credentials | yes | no |
| Reports, Team, Settings | yes | no |
| Enrol, record payments, upload documents | yes | yes |

## Files and security
JPG, PNG, WebP or PDF up to 5 MB, checked by content. Files are private and open by a 60-second link. CSV export guards against spreadsheet formulas. Security headers on every page.

## Backup, import and printing
- Each table downloads as CSV or JSON.
- The owner picks a Google Sheet and how often to copy into it (off, hourly, daily, weekly). "Sync now" saves the link on screen and copies at once, at any time. A scheduler calls /backup/cron hourly and the app copies only when one is due.
- Owner downloads students, admissions, fees, payments, refunds and income/expenses as CSV (Excel and Google Sheets open them). Voided rows are included and marked.
- Owner imports students from a CSV. Bad lines are listed and skipped, an existing CNIC is skipped and never changed, at most 500 per file.
- A voucher or receipt printed a second time shows "Duplicate copy". Receipts are kept per payment with a print count.
- Each posted payment links to its own receipt page.

## Not covered yet
- The Google setup (service account key, service role key, cron secret) is yours to add. Until then Sync now and the schedule show a plain message.
- Creating users from the Team page (done in Supabase Authentication).
- `pnpm test:e2e` signed-in journey (needs `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD`).

`db/tests/money_flow.sql` was run against the real project: all 9 cases passed.

## Pay the rest by (migration 0017)

- Any team member can set, change or clear a date on a fee that still has something to pay (admission page, fee row).
- A past date, a date more than two years away, and a date on a fully paid fee are refused. Clearing is always allowed.
- A fee counts as due once its date arrives, even before its session starts.
- The dashboard "Balances due" line shows how much is overdue and since when, and late balances are listed first, longest late first.
- The voucher, statement and PDF print "Pay the rest by <date>" under a fee while something is left on it.
- Wording on payments: "installment N" is only printed for a semester paid in parts. A semester cleared by one payment prints without it.

## Passwords
- The owner resets an assistant's password from the Team page. The app shows a temporary password once. It works for 24 hours, all of that person's sessions end, and they must choose their own password at sign-in before doing anything else.
- Anyone signed in can change their own password from the menu. Their other sessions end.
- The owner can make 8 single-use recovery codes in Settings (the current password is asked first). `/forgot-password` takes the owner email, one code and a new password. Five wrong tries lock that email for 15 minutes. Making a new set cancels the old one.
- Last resort: set a new password for any user in the Supabase dashboard, under Authentication, then Users.
- Needs `SUPABASE_SERVICE_ROLE_KEY` on the server. Without it the reset and recovery pages say so plainly.

## Enrolment drafts
- An unfinished enrolment is saved on the server a moment after the person stops typing, under their own name. Nobody else can see it, not even the owner. It is kept 30 days after the last change, and a person can keep up to 20.
- Passwords, the student photo and attached files are never saved in a draft. The app removes them before sending, the server removes them again, and the database refuses them. After continuing a draft they are typed or attached again.
- An untouched form makes no draft.
- Several drafts can exist at once. "Your drafts" lists them, each with Continue and Delete (with a confirm). "Start another enrolment" opens a blank form and leaves the other draft alone.
- Refreshing, closing the tab or leaving the page keeps the draft. Hiding the tab saves it at once. Closing the page with changes that are not saved yet shows the browser's warning.
- If the connection drops, the typing stays on screen with a clear message, and the save is retried after 3 seconds, 10 seconds, then every 30.
- If the same draft is changed in another tab or device, saving pauses and the person chooses: load the newer copy, or keep what is on screen as a new draft. Nothing is overwritten.
- If a draft is deleted elsewhere while it is open, the next save makes it again, so typing is never lost.
- Too many drafts or too large a draft shows a message, and the form keeps working.
- A finished enrolment deletes its draft. Old versions of the app kept drafts, passwords included, in the browser: those are wiped when the sign-in page or the enrolment form opens.
