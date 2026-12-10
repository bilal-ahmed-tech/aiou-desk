# AIOU Desk — Final Plan

**Date:** 24 Nov 2026
**Use this one.** It replaces v0.2, v0.3 and v0.4. Earlier files are only a reference for "later" ideas.

## The rule

A student comes with his CNIC, his father's CNIC and a photo. The teacher should enrol him in about a minute. Only important things are in the app. Nothing is blocked because a document or an optional field is missing.

---

## 1. What the teacher does

1. Add a student (one form).
2. Record payments in parts, with dates, and attach the student's screenshot if he sends one.
3. Print a voucher, or save it as an image and send it on WhatsApp.
4. Update the status when AIOU confirms, objects or rejects.
5. Check the dashboard for what needs attention and what he earned.
6. Add expenses and other income.

Backup runs by itself.

---

## 2. Enrolment form

### Required (nine fields)

| Field | Notes |
|---|---|
| Student name | |
| Father's name | |
| CNIC / B-Form number | If it already exists: "open existing student?" |
| Phone | |
| Programme | Already in the repo |
| Session / batch | Already in the repo |
| Number of semesters | Pre-filled from the programme |
| **Student fee per semester** | Includes your commission |
| **AIOU fee per semester** | Goes to AIOU |

### Optional, on the same screen

Discount (fixed or percent), first payment (amount, date, method, screenshot), photo and documents, WhatsApp, email, district and address, AIOU student ID and LMS/CMS passwords, referral name and phone, notes. These already exist in the repo form, so keep them.

### Live preview under the fee boxes

```
Commission per semester   5,000
Total fee (4 semesters)   340,000
Discount                  −2,000
Student will pay          338,000
Your commission           18,000
```

If the discount is bigger than the commission, a red warning shows: "Discount is more than your commission by Rs X." Saving is still allowed.

---

## 3. Documents

Each upload has a **category** that says what it is. Only the major ones are listed, plus **Other**.

| Category | |
|---|---|
| Photo | |
| Student CNIC / B-Form | |
| Father CNIC | |
| Certificate / Marksheet | |
| **Other** | The teacher types a short name, for example "Domicile" or "Equivalence letter" |

- **None are required.** The student page shows a tick row (Photo ✓, CNIC ✓, Father CNIC ✗…) as a reminder only.
- Upload from the phone camera or gallery. Images or PDF, up to 5 MB, resized automatically.
- A wrong file can be replaced. The old one is kept and marked replaced.
- Files are private, stored in Supabase Storage.

### Payment proof (screenshots)

Payment proof is separate from documents. It is attached where the money is recorded.

- **On every payment:** an **Attach image** button. The teacher adds the screenshot the student sent (Easypaisa, JazzCash, bank transfer, challan).
- **On the AIOU fee for a semester:** **Mark AIOU fee paid** with date, challan number (optional) and screenshot.
- Proof shows as a small thumbnail next to the payment, and opens when tapped.
- Proof is optional. A payment can be saved without it.

### If the student paid the AIOU challan himself

Add a payment with method **"Paid AIOU challan (student)"**, attach his screenshot, and enter the amount.

- It counts toward what the student has paid, and marks that part of the AIOU fee as paid.
- It is **not** money the teacher received, so "Collected" does not include it and the teacher does not owe it to AIOU.
- Your commission stays the same.

---

## 4. Statuses (five)

| Status | Meaning |
|---|---|
| **Advance** | Added to an upcoming batch before it opens |
| **In process** | Collecting details or submitting to AIOU |
| **Objection** | AIOU raised a problem |
| **Confirmed** | AIOU confirmed |
| **Cancelled** | Rejected by AIOU, or the student left. A reason is chosen: *Rejected by AIOU / Student left / Changed programme / Other* |

**Objection:** on the student page, **Add objection**: date, short note (for example "short fee", "certificate missing"), tick **Resolved** later. If AIOU wants extra money, use **Add extra fee**.

**Cancelled:** pick the reason, add a note. If money was returned to the student, record **Money returned** (amount, date). The app does not work out AIOU refund rules.

**Checked:** on **Confirmed** there is a switch **Needs check**. Someone allowed to check taps **Mark as checked**; the app saves who and when. It is called "Checked", not "Verified", because AIOU uses "Verified" to mean confirmed.

---

## 5. Roles (two)

| Role | Can do |
|---|---|
| **Owner** (teacher) | Everything |
| **Assistant** | Add and edit students, record payments, upload documents and proof, print vouchers, update status, add expenses |

The Assistant **cannot** see AIOU fee or commission, change fees or discount, void payments, run backups or manage users. In Settings the Owner can switch on **"Assistant can see commission."** Roles are enforced in the database, not only by hiding buttons.

---

## 6. Money

```
Total fee          = student fee × semesters
AIOU total         = AIOU fee × semesters
Commission         = Total fee − AIOU total
Discount           = fixed, or percent of Total fee (rounded to the rupee)
Student will pay   = Total fee − Discount
Your commission    = Commission − Discount
```

The whole discount comes out of your commission. Example: fee 85,000, AIOU 80,000, discount 2,000 → student pays **83,000**, you keep **3,000**.

**Semesters.** Saving the admission creates one row per semester, each with its own student fee and AIOU fee. Later rows can be edited if AIOU changes its fee. Paying semester 1 fills the first row; it does not create a new admission.

**Add extra fee** (one button for reappear, late, short fee, exam-centre change, rechecking, name correction, anything else): *What for? / Student pays / AIOU gets / Due date.* Enter 0 in "Student pays" if you pay it yourself, and your commission falls by that amount automatically.

**Payments.** Add payment: date, amount, method (cash, bank, Easypaisa, JazzCash, paid AIOU challan by student, other), note, optional image.
- Many payments allowed, each with its own date.
- They fill the oldest unpaid semester first.
- Receipts are numbered in order (RCP-0001, RCP-0002…).
- A wrong payment is voided with a reason (Owner only), never deleted.
- Overpayment shows as credit.

**Income.** Student payments are not income. The dashboard shows *Commission earned* (on Confirmed admissions), *Collected*, and *Still to collect*. **Net = commission earned + other income − expenses.**

---

## 7. Vouchers

Three prints from the student page: **Receipt** (one payment), **Statement** (everything), **Fee voucher** (what is due).

- Print, **Save as image**, Save as PDF.
- **Student copy** shows only what the student pays and never shows AIOU fee or commission. **Office copy** shows everything.
- Every payment has its own line: date, receipt number, method, amount, balance after. No more "2nd paid".
- A line shows "Proof attached" when a screenshot exists.
- A printed voucher is saved as it was. A reprint says **Duplicate copy**.
- Footer: "Issued by [teacher name], [phone]."

| # | Date | Receipt | Method | Amount | Balance after |
|---|---|---|---|---|---|
| 1 | 10 Aug 2026 | RCP-0412 | Cash | 40,000 | 296,600 |
| 2 | 05 Sep 2026 | RCP-0457 | Easypaisa | 41,000 | 255,600 |

*(Example figures.)*

---

## 8. Dashboard

**This month:** Commission earned · Other income · Expenses · **Net** · Still to collect. (The Assistant does not see commission or net.)

**Needs attention** (each a clickable list):
1. Objections not resolved
2. Confirmed, waiting for check
3. No news from AIOU (applied more than 21 days ago; the number is a setting)
4. Balances still due
5. Advance students when their batch is about to open

---

## 9. Other income and expenses

One page, one small form: date, income or expense, category, amount, note. The teacher edits a short category list (starting ideas: *Income:* other work, assignments, printing. *Expense:* rent, internet, electricity, printing, travel, staff, other). A wrong entry is voided with a reason. Student payments are never entered here, so nothing is counted twice.

---

## 10. Backup

- Google Sheet backup runs daily, plus a **Backup now** button (Owner). Tabs: Students, Admissions, Semesters, Payments, Expenses and Income.
- Passwords are not copied to the Sheet.
- A failed backup shows a red banner on the dashboard.
- Photos, documents and payment proof stay in Supabase Storage. The Sheet keeps only their names.
- The Sheet is a readable safety copy, not a one-click restore.

---

## 11. Common situations

| Situation | What the app does |
|---|---|
| Student pays in parts | Add payment each time; each line has date and balance |
| Student sends a payment screenshot | Attach it to the payment |
| Student paid the AIOU challan himself | Payment method "Paid AIOU challan (student)" with his screenshot |
| Student pays before the batch opens | Status **Advance**; payment recorded; not income |
| Next semester starts | Dashboard shows it due; teacher checks the fee row, then collects |
| AIOU changes its fee | Edit that semester's row |
| Discount more than commission | Warning, but allowed |
| Discount agreed later | Owner edits; balance recalculates; change is logged |
| AIOU objection | Add objection note; add extra fee if AIOU wants money |
| AIOU says nothing | Shows in "No news from AIOU" |
| AIOU rejects, or student leaves | **Cancelled** with a reason; record "Money returned" if any |
| Student changes programme | Cancel the old admission (reason: changed programme), add a new one; Owner can move a payment |
| Student stops paying midway | Mark Cancelled; unpaid semesters stop counting |
| Wrong payment recorded | Owner voids it with a reason and re-enters |
| Student overpays | Shows as credit |
| Same CNIC entered twice | "Open existing student". One student can have more than one admission |
| No father CNIC or photo yet | Saves anyway; tick row shows it is missing |
| Under 18 | B-Form accepted in the same field |
| Late, reappear, exam-centre or rechecking fee | **Add extra fee** |
| Two people open the same student | The second to save sees "changed — reload" |
| Voucher printed, then something changes | Old print stays as saved; new statement shows the change |
| Same phone on two students | Allowed |
| Backup fails | Red banner on dashboard |

---

## 12. Data (what the developer builds)

| Table | Key contents |
|---|---|
| `students` | Name, father's name, CNIC/B-Form, phone, optional contact and AIOU login fields |
| `admissions` | Student, programme, batch, student fee, AIOU fee, semesters, discount, status, cancel reason, needs-check, checked by/at |
| `fee_items` | One row per semester and per extra fee: description, student fee, AIOU fee, due date, AIOU-paid flag, AIOU-paid date and proof |
| `payments` | Receipt number, amount, date, method, note, proof image, status (posted / voided), void reason |
| `payment_allocations` | Which fee item each payment fills |
| `documents` | Student, category (Photo / Student CNIC / Father CNIC / Certificate / Other), name for Other, file, replaced flag |
| `objections` | Admission, date, note, resolved |
| `ledger_entries` | Other income and expenses, category, amount, note, status |
| `users` | Role (Owner / Assistant) |
| `settings` | Business details, "Assistant can see commission", no-news days, categories |
| `voucher_snapshots` | Saved copy of each printed voucher |
| `audit_log` | Who changed fees, discount, status, payments |
| `backup_runs` | Time, success or failure |

The repo already has challans, books, programmes and batches. Keep them.

Rules: money is stored as exact amounts and calculated in one place in the database; dates use Asia/Karachi; money records are voided, never deleted; every table has row-level security; the commission total is always calculated, never typed.

---

## 13. Build order

| Step | What | After this the teacher can… |
|---|---|---|
| 0 | Fix database drift: the migrations lack columns the app saves and reject values the code writes. Check the real database and align the migrations first. | Save a student reliably |
| 1 | Two fee boxes, discount, live preview, one row per semester | Enrol with the right commission |
| 2 | Add payment, void, numbered receipts, **payment image upload**, voucher with every payment, save as image | Replace the paper register and old voucher |
| 3 | Five statuses, objection notes, needs-check, dashboard lists | Track what AIOU is doing |
| 4 | **Document upload by category** | Keep scans in one place |
| 5 | Expenses, other income, Assistant role | Know his real net income |
| 6 | Google Sheet backup | Feel safe |

---

## 14. Decisions made (change in Settings or tell me)

1. A percent discount comes off the **total fee** for all semesters, rounded to the rupee.
2. **Commission earned** counts when the admission is **Confirmed**; collected money is shown next to it.
3. The Assistant **cannot see commission or fees** unless the Owner switches it on.

---

## 15. Not in this version

Qualification records and eligibility warnings, course-by-course tracking, AIOU challan cancellation tracking, AIOU refund tracking, encrypted password reveal log, WhatsApp templates, referral payouts, restore tool. These can be added later if the teacher asks.
