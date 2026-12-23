# 03 Cases

What the app does in every situation we have thought of. Read the story first, then use the table
when something odd happens.

## A five year story

Ayesha joins a four semester programme in Autumn 2026. Student fee is 8,000 a semester. AIOU fee
is 6,000 a semester. The commission is 2,000 a semester.

1. **Enrol (Autumn 2026).** She chooses First year, so two fee lines are entered: semester 1 = 8,000, semester 2 =
   8,000. The admission starts as In process. Total fee so far 16,000. Commission so far 4,000.
2. **First payment, in part.** She pays 5,000 cash. Semester 1 is paid in part: 5,000 paid, 3,000
   left. Receipt RCP-0001.
3. **Second payment spills over.** She pays 6,000 two weeks later. 3,000 finishes semester 1 and
   3,000 goes to semester 2 (5,000 left). Receipt RCP-0002. The voucher now says "installment 1"
   and "installment 2" next to semester 1, because it was paid in two payments.
4. **Pay the rest by.** The owner sets 31 January on semester 2. On 1 February it counts as late
   and appears on the dashboard under Balances due with its age.
5. **AIOU asks for a document.** The assistant adds an objection "certificate missing". The status
   becomes Objection and it is listed on the dashboard. The certificate arrives, the assistant
   uploads it, presses Resolve, chooses "fixed" with a note, then sets the status to In process.
6. **AIOU confirms.** The owner sets Confirmed. Commission now counts for the dashboard. The owner
   marks "needs check", and later someone marks it checked.
7. **Overpayment.** In February she pays 7,000 when 5,000 is left. 5,000 finishes semester 2 and
   2,000 is kept as credit.
8. **Next year (Spring 2027 start).** The dashboard lists her under "Next year's fee not entered".
   The assistant presses Add next year and enters 8,500 and 8,500 (AIOU raised its fees to 6,500).
   The 2,000 credit is used at once. Semester 3 shows 2,000 paid and 6,500 left. The commission
   for these two new lines (4,000) counts in the month they are added, not in the month she
   enrolled.
9. **AIOU raises a fee mid year.** The owner edits that semester's fee line. The balance
   recalculates and the change is in the Change history.
10. **She stops paying in year four.** After no payment for a long time the owner cancels the
    admission with the reason "student left". Money paid stays on record. Unpaid semesters stop
    counting as money to collect.
11. **A year later she returns.** The owner opens a new programme from her student page. The same
    student, a new admission. Her old payments stay with the old admission.

## Cases, in groups

### Payments

| Situation                                                 | What happens                                                                                                                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Student pays in parts                                     | Each payment is its own line with its date and the balance after it                                                                      |
| Payment bigger than the oldest unpaid fee                 | Fills fees oldest first, the rest goes to the next fee                                                                                   |
| Payment bigger than everything owed                       | The extra is kept as credit and used when the next year is added                                                                         |
| Student pays before the batch opens                       | Status Advance. The payment is recorded but is not counted as income                                                                     |
| Student paid the AIOU challan himself                     | Record it with "The student paid AIOU directly" and his screenshot. It counts as paid by the student but is not "Collected" by the agent |
| Wrong amount or wrong student entered                     | Owner cancels the payment with a reason, then records it correctly. The old one stays visible, struck through                            |
| Money recorded on the wrong admission of the same student | Owner moves the payment to the right admission                                                                                           |
| Money has to go back to the student                       | Owner records a refund against the payment                                                                                               |
| Same payment entered twice                                | The owner cancels one. Both stay on record                                                                                               |
| Payment with a date in the future, or a very old date     | Refused                                                                                                                                  |
| Zero or negative amount                                   | Refused                                                                                                                                  |
| Method "Other" with no note                               | Refused. Write a short note                                                                                                              |
| Student asks for proof                                    | Print the receipt for that payment, or a statement for everything                                                                        |

### Fees and discounts

| Situation                                                                                        | What happens                                                                                                                                |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Next semester starts                                                                             | Dashboard lists next year's fee not entered. Add next year, then collect                                                                    |
| AIOU changes its fee                                                                             | Edit that semester's fee line. Past payments are not touched                                                                                |
| AIOU asks for an extra fee (late fee, reappear, exam centre change, rechecking, name correction) | Add extra fee. It is a separate line that can be paid like any other                                                                        |
| Discount agreed later                                                                            | Owner changes the discount. The balance recalculates. It is in the Change history                                                           |
| Discount bigger than the commission                                                              | Red warning, but it saves                                                                                                                   |
| Fifth semester on a four semester programme                                                      | Refused                                                                                                                                     |
| Student pays the whole programme at once                                                         | Choose Whole programme and enter every semester's fee. Full fee and full commission are on record, counted in the month of enrolment      |
| Student pays half the programme now                                                              | Choose Half the programme. The other half is added later with Add next year, and its commission counts in the month it is added           |
| Number of fees that is not a year, half or the whole programme                                   | Refused                                                                                                                                     |
| Student wants only one semester now                                                              | Enter only semester 1 (a one semester programme) or use First year                                                                          |
| AIOU fee is not known yet                                                                        | A suggested fee stays marked not confirmed and is listed on the dashboard under AIOU fees to confirm until the owner confirms or changes it |
| Fee date is wrong                                                                                | Set or clear the pay-by date. Past dates and dates over two years away are refused                                                          |
| Fee is already fully paid                                                                        | A pay-by date cannot be put on it                                                                                                           |

### Admissions and status

| Situation                                    | What happens                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| AIOU raises an objection                     | Add objection. The status becomes Objection and it stays on the dashboard                     |
| An objection cannot be fixed                 | Resolve it as "could not be fixed" with a note, then cancel or change the status              |
| Trying to confirm while an objection is open | Refused: "Resolve the open objections first"                                                  |
| AIOU says nothing for 21 days (a setting)    | Listed under No news from AIOU                                                                |
| AIOU rejects it, or the student leaves       | Cancel with a reason. A refund can be recorded                                                |
| Student changes programme                    | Cancel the old admission (changed programme), add a new one, and the owner can move a payment |
| Student stops paying midway                  | Cancel the admission. Money paid stays on record, and commission stays on the lines paid in full |
| Student paid 2 semesters and leaves          | Cancel with the reason "student left". The 2 paid semesters keep their commission. Unpaid semesters stop counting. Refund the money only if you return it |
| Matric or FSc admission                      | Two years, one fee a year: Year 1 and Year 2, one year apart. No semester count is asked      |
| Cancelled by mistake                         | Only the owner can reopen it. Both actions are logged                                         |
| Add next year to a cancelled admission       | Refused                                                                                       |
| Move a payment to a cancelled admission      | Refused                                                                                       |

### Students and information

| Situation                                        | What happens                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------- |
| Same CNIC entered twice                          | Refused. The app offers to open the existing student                       |
| CNIC typed with letters or too long              | Not accepted. It stops at 13 digits and adds the dashes                    |
| Student is under 18                              | The B-Form number goes in the same field                                   |
| Father's CNIC, photo, email or documents missing | The student saves anyway. The tick row shows what is missing               |
| CNIC was typed wrongly                           | Only the owner can change it                                               |
| Two people edit one student at once              | The second save is refused and asks to reload, so nothing is lost silently |
| Student has more than one degree                 | Add one Education entry per degree                                         |
| Phone and WhatsApp are the same                  | Choose "same as phone"                                                     |

### Papers (voucher, receipt, statement)

| Situation                                         | What happens                                                |
| ------------------------------------------------- | ----------------------------------------------------------- |
| Voucher printed, then fees change                 | The old print stays as it was. A new print shows the change |
| Printed a second time                             | It says Duplicate copy                                      |
| Student asks for a voucher with only what is left | Choose "Only what is still unpaid"                          |
| Student should not see the AIOU fee               | The student copy never shows it. Only the office copy can   |
| Cancelled payment                                 | Never appears on any paper                                  |
| Semester paid in one payment                      | No "installment" word. It appears only when paid in parts   |
| No "Paid to" name wanted                          | Leave the Paid to box unticked. Nothing is printed          |

### People, sign in and safety

| Situation                                     | What happens                                                                             |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Assistant forgets the password                | The owner resets it. A temporary password works for 24 hours and must be changed         |
| Owner forgets the password                    | One of the 8 recovery codes, from the sign in page. Five wrong tries lock for 15 minutes |
| Someone leaves the team                       | Turn off access. Their sessions end                                                      |
| Assistant opens an owner page                 | A plain "not allowed" page. The database also refuses the data                           |
| Signed in but no role                         | A page that says so and how to fix it, with Sign out                                     |
| Closing the tab in the middle of an enrolment | The draft is kept. Continue it from the list                                             |
| Internet drops while typing                   | What you typed stays on screen and saving retries by itself                              |
| Same draft open on two devices                | You choose which copy to keep. Nothing is overwritten                                    |

### Files, storage and backup

| Situation                             | What happens                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| Large phone photo                     | Made smaller in the browser first. A note shows the new size                 |
| A PDF                                 | Never changed                                                                |
| Wrong file type (for example .exe)    | Refused. The real type is checked, not the name                              |
| Photo still over 5 MB after shrinking | Refused with a plain message                                                 |
| Storage nearly full                   | Amber from 80 percent, red from 95 percent, on the dashboard and Backup page |
| Backup fails                          | A red notice with the reason, the time of the last good copy and Try again   |
| Backup is late                        | An amber notice and a Copy now button                                        |
| Import file has bad lines             | They are listed and skipped. Good lines are imported                         |
| Import has a CNIC that already exists | Skipped. The existing student is never changed                               |
