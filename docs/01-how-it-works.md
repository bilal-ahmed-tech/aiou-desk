# 01 How it works

The rules of AIOU Desk in plain words. Nothing here needs any computer knowledge.

## The big picture

An education agent enrols students into Allama Iqbal Open University (AIOU) programmes. For each
student the agent collects fees, often in parts, sends the admission to AIOU, waits for AIOU to
confirm it, and keeps a commission. AIOU Desk keeps all of that in one place: who the student is,
what they owe, what they paid and when, what AIOU said, and what the business earned.

## Student and admission

- A **student** is a person. The **CNIC** (or **B-Form** for someone under 18) identifies them. The
  same number cannot be entered twice. If you try, the app offers to open the student who already
  exists.
- An **admission** is one programme for that student, starting in one session (Spring or Autumn of
  a year). One student can have many admissions over the years, for example Matric, then
  Intermediate, then a Bachelor degree.
- **Nothing optional blocks saving.** A student can be saved without a photo, a father's CNIC, an
  email or any document. The student page shows a row of ticks that only reminds you what is
  missing.
- Phone and WhatsApp: the WhatsApp number can be "same as phone", a different number, or none.
  Call and WhatsApp buttons use these.

## Fees: a year, half the programme or all of it

- A **year is two semesters.** At enrolment you choose how much the student is paying for:
  **First year**, **Half the programme** or **Whole programme**. The form shows only the choices
  that make sense. A four semester programme offers First year (2) and Whole programme (4). An
  eight semester programme offers First year (2), Half (4) and Whole (8). A programme of two
  semesters or fewer has nothing to choose.
- **Matric and FSc are different.** They are two year programmes with **one fee a year, not
  semesters.** The form does not ask for a number of semesters. It shows **Year 1** and **Year 2**.
  You choose **First year** (Year 1 only) or **Both years**. Year 2 falls one year after Year 1 (for
  example Autumn 2026, then Autumn 2027). **Add next year** adds one year at a time.
- When a student pays for the whole programme at once, you enter every semester's student fee and
  AIOU fee now, so the full fee and the full commission are on record from the start.
- When fees are left for later and the next year is near, the dashboard lists the student under **Next year's fee not
  entered**. **Add next year** takes the next two fee lines.
- Every semester is its own **fee line** with a student fee, an AIOU fee and, if you want, a
  **pay the rest by** date.
- **Extra fees** are separate lines: late fee, reappear, exam centre change, rechecking, name
  correction, or anything else AIOU asks for.
- A programme never gets more semesters than it has. Asking for a fifth semester on a four
  semester programme is refused. At enrolment the number of fee lines must be the first year,
  half the programme or the whole programme. Any other number is refused.

## Money, in numbers

All amounts are whole rupees.

```
Total fee         = student fee x number of semesters
AIOU total        = AIOU fee x number of semesters
Commission        = Total fee - AIOU total
Discount          = a fixed amount, or a percent of Total fee (rounded to the rupee)
Student will pay  = Total fee - Discount
Agent commission  = Commission - Discount
```

The whole discount comes out of the agent's commission, because AIOU still gets its full fee.

Example: student fee 85,000, AIOU fee 80,000, discount 2,000. The student pays 83,000. The agent
keeps 3,000. If a discount is bigger than the commission, the form shows a red warning ("Discount
is more than your commission by Rs X") but still saves, because sometimes the owner chooses that.
The discount comes off semester 1 first.

**What is income?** Only commission. What a student pays is not income. It is money held for
AIOU plus the agent's commission. Commission is counted **fee line by fee line**. A line counts in the month it was added, but
  never earlier than the month AIOU confirmed the admission. So a student who pays the whole
  programme at once brings all the commission in that month, and a later year added with **Add
  next year** brings its commission in the month you add it. Old months never change.

## Payments

- A payment has an amount (more than zero), a date (never in the future), a method, an optional
  note (required when the method is Other) and an optional screenshot as proof.
- **Methods:** Cash, ABL, MCB, FWBL, NBP, Upaisa, Easypaisa, JazzCash, 1-Link and Other.
- **A payment fills the oldest unpaid fee first.** If it is bigger than that fee, the rest goes to
  the next fee. If it is bigger than everything owed, the extra is kept as **credit** and used the
  moment the next year is added.
- **Each payment gets its own receipt number**, in order: RCP-0001, RCP-0002 and so on.
- **The student paid AIOU directly.** If the student paid the AIOU challan himself, record it with
  that box ticked and attach his screenshot. It counts toward what the student has paid, and that
  part of the AIOU fee counts as paid. It is not money the agent received, so it does not appear
  under **Collected** on the dashboard.
- **Money is never deleted.** A wrong payment is **cancelled** with a reason (owner only). It stays
  on record, struck through, and the fees it had paid open again.
- The owner can also **move a payment** to another admission that is not cancelled (the money is
  placed again, oldest unpaid fee first), and **record a refund** against a payment.

## Pay the rest by (due dates)

Any team member can set, change or clear a date on a fee that still has something left to pay. The
app refuses a date in the past, a date more than two years away, and a date on a fully paid fee. A
fee is **late** once its date arrives. The dashboard line **Balances due** shows how much is late
and since when, and the longest late is listed first. The voucher prints "Pay the rest by (date)"
under any fee with something left.

## Statuses

| Status     | Meaning                                                     |
| ---------- | ----------------------------------------------------------- |
| Advance    | Added for a batch that has not opened yet                   |
| In process | Collecting details or sent to AIOU                          |
| Objection  | AIOU raised a problem                                       |
| Confirmed  | AIOU confirmed it. Commission now counts                    |
| Cancelled  | AIOU rejected it, or the student left. A reason is required |

The usual path is Advance or In process, then Confirmed. Adding an objection sets the admission to
Objection. To move it on, resolve the objection first, then change the status yourself.

- **Objections.** Add a dated note ("short fee", "certificate missing"). When it is dealt with,
  press **Resolve**, say whether it was **fixed** or **could not be fixed**, and write a short note
  (up to 500 characters). An open objection cannot stay hidden: it is listed on the dashboard until
  resolved, and the app refuses to change the status (other than cancelling) while one is open. If
  AIOU wants extra money, add an extra fee line.
- **Needs check and Checked.** On a Confirmed admission the owner can flag **needs check**. Someone
  allowed to check marks it **checked**, and the app records who and when. The word "Verified" is
  not used, because AIOU uses it to mean confirmed.
- **No news.** An in process admission with no update for a number of days (21 by default, set in
  Settings) is listed under **No news from AIOU**.
- **Cancelling** needs a reason: rejected by AIOU, student left, changed programme, or other. Money
  already paid stays on record. Unpaid semesters stop counting. Cancelling and reopening are both
  logged.
- **When a student leaves after paying.** The money paid stays. The **commission is kept for every
  fee line that was paid in full** (for example the two semesters a student paid before leaving).
  Unpaid lines and lines paid only in part earn nothing. If the owner records a refund of all the
  money, the commission drops to zero. If part is refunded, the paid lines still count until
  everything is returned.

## Student information the form asks for

Identity: full name, father's name, CNIC or B-Form. Contact: phone, WhatsApp choice, email
(optional). Location: province, district, tehsil, address. Referral name and phone (optional) and
notes. For the admission: programme group and programme, delivery (distance learning or face to
face), starting session, number of semesters, the fees and an optional discount. Then a review
step.

**Education history** is a separate list on the student page, like the AIOU admission form: one
entry per degree (Matric, Intermediate, Bachelor, Master, Diploma or Other) with institute, roll
number, passing year, marks, grade and an optional certificate. Add as many as the student has.

## Who can do what

| Action                                                                     | Owner | Assistant                              |
| -------------------------------------------------------------------------- | ----- | -------------------------------------- |
| Enrol a student, edit details, record payments, upload documents and proof | yes   | yes                                    |
| Print vouchers, receipts and statements                                    | yes   | yes                                    |
| Change admission status, add and resolve objections, add extra fees        | yes   | yes                                    |
| Set or clear a "pay the rest by" date                                      | yes   | yes                                    |
| Add other income and expenses                                              | yes   | yes                                    |
| See AIOU fee, commission and net                                           | yes   | no (unless Settings allows commission) |
| Give a discount, cancel a payment, move a payment, record a refund         | yes   | no                                     |
| Mark the AIOU fee as paid, confirm AIOU fees from the dashboard            | yes   | no                                     |
| Change a student's CNIC                                                    | yes   | no (sees it, cannot edit)              |
| Reveal or remove a saved student login (LMS or CMS password)               | yes   | no                                     |
| Reports and downloads, Change history, Backup and import, Team, Settings   | yes   | no                                     |

This is enforced in the database, not only by hiding buttons. An assistant who types the address
of an owner page sees a plain "not allowed" page, and the database refuses the data even if the
page were skipped.
