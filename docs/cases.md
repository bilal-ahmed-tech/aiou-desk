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
Search, profile with all admissions, edit with a version check so two people cannot overwrite each other. CNIC cannot be edited. A duplicate CNIC is refused.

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

## Not covered yet
- A "Duplicate copy" mark on reprinted vouchers.
- Single-payment receipt printing.
- Creating users from the Team page (done in Supabase Authentication).
- `pnpm test:e2e` signed-in journey (needs `E2E_OWNER_EMAIL` and `E2E_OWNER_PASSWORD`).

`db/tests/money_flow.sql` was run against the real project: all 9 cases passed.
