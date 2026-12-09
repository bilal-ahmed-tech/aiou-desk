# User journey: one student, from enrolment to the last payment

Example: Ayesha enrols in a 4-semester programme. The teacher (owner) enters one
year of fees at a time. A year is two semesters. All amounts are whole rupees.

## 1. Enrol (owner or assistant)
1. Open **Enrol student** and fill the steps: student, programme and session, fees, review.
2. Fees step: enter the **first year only** (1 or 2 semesters). Example: semester 1 = 8,000, semester 2 = 8,000.
3. The owner may also enter the AIOU fee per semester (assistants never see it) and a discount.
4. Save. The student, admission and two fee lines are created. Status: advance.
5. A duplicate CNIC is refused with a plain message.

## 2. First payment, in part
1. Open the admission, **Record payment**: 5,000 by cash.
2. The payment fills the oldest unpaid fee first: semester 1 shows paid 5,000, remaining 3,000 ("paid in part").
3. The admission page shows every payment with date, method, amount and receipt number.

## 3. Second payment spills over
1. Record 6,000. It first clears the 3,000 left on semester 1, then puts 3,000 on semester 2.
2. Semester 1 is paid in full. Semester 2 is paid in part, 5,000 remaining.

## 4. Overpayment
1. Record 7,000 when 5,000 remains. 5,000 clears semester 2 and 2,000 is kept as **credit**.
2. Credit is used automatically when the next year's fees are added.

## 5. Next year
1. When the next session is near, the dashboard lists Ayesha under **Next year's fee not entered**.
2. Open **Add next year**, enter the two semester fees. Credit is applied on save.
3. When every year is entered the action disappears.

## 6. Voucher
1. **Print voucher**. The AIOU logo is at the top, with no agency name.
2. Tick what to show: student, programme, fees, only pending fees, payments, totals, date, and a "Paid to" line (default name Muhammad Naeem, editable in Settings).
3. Only ticked parts print. Voided payments never appear.

## 7. Things that can go wrong
- **Wrong payment**: owner voids it, and the fees it paid re-open.
- **Refund**: owner records a refund against a payment; voiding it restores the balance.
- **Objection from AIOU**: add an objection, resolve it later. Status moves to objection and back.
- **Cancel**: needs a reason. Money already paid stays on record and can be refunded.
- **Extra fee**: add it as a new fee line, and it is paid after older fees.

## 8. Owner view of money
- Dashboard opens on **all months**. Pick a month to narrow it; "All months" returns.
- Commission, AIOU fee and net show only to the owner (or to assistants if Settings allows commission).
- Reports: yearly totals and a CSV download. Ledger: other income and expenses.
