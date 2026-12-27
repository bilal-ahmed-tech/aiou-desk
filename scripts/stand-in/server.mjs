/* eslint-disable @typescript-eslint/no-unused-vars -- a throwaway stand-in; unused placeholders are fine */
// A local stand-in for Supabase with made-up data. It exists only so the app can be
// opened, clicked through and screenshotted without a real database or real people.
//
//   node scripts/stand-in/server.mjs                 8 demo students
//   ROWS=1500 node scripts/stand-in/server.mjs       1,500 students plus matching admissions,
//                                                    payments, ledger and history rows
//   MOCK_ROLE=assistant ...                          sign in as an assistant, not the owner
//   MOCK_BACKUP=failed|late|none|waiting ...         what the backup status shows (default ok)
//   MOCK_STORAGE=warn|full|empty ...                 how full storage looks (default 312 MB of 1 GB)
//   MOCK_ROLE=none ...                               signed in but with no profile (no-access page)
//   MOCK_ROLE=off ...                                an assistant the owner turned off (no-access page)
//
// Start the app against it:
//   NEXT_PUBLIC_SUPABASE_URL=$MOCK_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in pnpm dev   (see .env.example)
// It ignores most filters and ordering; it is for layout checks, not for testing queries.
import http from "node:http";
import crypto from "node:crypto";
import { MOCK_URL, MOCK_PORT, LOGIN_EMAIL } from "../config.mjs";
const OWNER = "11111111-1111-4111-8111-111111111111";
const ASSIST = "22222222-2222-4222-8222-222222222222";
const ROWS = Math.min(Math.max(Number(process.env.ROWS ?? 0) || 0, 0), 20000);
const PORT = MOCK_PORT;
const OWNER_EMAIL = LOGIN_EMAIL;
const ASSIST_EMAIL = "assistant@example.com";
const ROLE = ["assistant", "none", "off"].includes(process.env.MOCK_ROLE ?? "") ? process.env.MOCK_ROLE : "owner";
const ME = ROLE === "owner" ? OWNER : ASSIST;
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const today = new Date(); const iso = (d) => d.toISOString().slice(0, 10);
const ago = (n) => iso(new Date(today.getTime() - n * 864e5));
const ts = (n) => new Date(today.getTime() - n * 864e5).toISOString();

// What the status strip shows. MOCK_BACKUP: ok (default), failed, late, none, waiting.
// MOCK_STORAGE: low (default), warn, full, empty. Both exist so every state can be looked at.
const BACKUPS = {
  ok: { backup_frequency: "daily", backup_last_ok: true, backup_last_status: "Copied 6 tables", backup_last_synced_at: ts(0.25), backup_sheet_id: "1AbCdEfGhIjKlMnOpQrStUvWxYz" },
  failed: { backup_frequency: "daily", backup_last_ok: false, backup_last_status: "Google says the sheet is not shared with the service account.", backup_last_synced_at: ts(2), backup_sheet_id: "1AbCdEfGhIjKlMnOpQrStUvWxYz" },
  late: { backup_frequency: "daily", backup_last_ok: true, backup_last_status: "Copied 6 tables", backup_last_synced_at: ts(6), backup_sheet_id: "1AbCdEfGhIjKlMnOpQrStUvWxYz" },
  none: { backup_frequency: "off", backup_last_ok: null, backup_last_status: null, backup_last_synced_at: null, backup_sheet_id: null },
  waiting: { backup_frequency: "daily", backup_last_ok: null, backup_last_status: null, backup_last_synced_at: null, backup_sheet_id: "1AbCdEfGhIjKlMnOpQrStUvWxYz" },
};
const BACKUP_STATE = BACKUPS[process.env.MOCK_BACKUP ?? "ok"] ?? BACKUPS.ok;
const MB = 1024 * 1024;
const STORAGE_USED = { low: 312 * MB, warn: 870 * MB, full: 1010 * MB, empty: 0 };
const STORAGE_BYTES = STORAGE_USED[process.env.MOCK_STORAGE ?? "low"] ?? STORAGE_USED.low;


// Seeded, so a run is repeatable. Mixes short, very long, unbroken and Urdu names on purpose.
function rng(seed) { let x = seed >>> 0; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); }
function generatedPeople() {
  if (ROWS === 0) return [];
  const r = rng(20261214);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const first = ["Ayesha", "Bilal", "Sana", "Hamza", "Zainab", "Usman", "Maryam", "Hassan", "Fatima", "Ali", "Hira", "Omar", "Noor", "Saad", "Iqra", "Talha", "Mahnoor", "Danish"];
  const last = ["Khan", "Ahmed", "Malik", "Tariq", "Hussain", "Raza", "Shah", "Siddiqui", "Chaudhry", "Qureshi", "Butt", "Mirza"];
  const longNames = ["Muhammad Abdul Rehman Siddiqui Al-Hashmi Qureshi", "Syeda Fatima Zahra Naqvi Bukhari Gillani", "Abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz", "محمد نعیم احمد خان", "عائشہ بی بی"];
  const progs = [
    ["Matric", "matric", 4, 7500], ["Intermediate (FA)", "intermediate", 4, 9000], ["BA", "bs-ba-bsc", 4, 12000],
    ["BS Computer Science", "bs-hssc", 8, 24000], ["Associate Degree in Education", "associate-subject", 4, 10500],
    ["Bachelor of Science in Information Technology (Honours) Programme for Working Professionals", "bs-hssc", 8, 31250],
  ];
  const statuses = ["in_process", "in_process", "confirmed", "confirmed", "confirmed", "objection", "advance", "cancelled"];
  const sessions = ["2025-autumn", "2026-spring", "2026-autumn", "2027-spring"];
  const out = [];
  for (let n = 0; n < ROWS; n++) {
    const prog = pick(progs); const sem = n % 9 === 0 ? 2 : 1; const fee = prog[3] + (n % 17 === 0 ? 1234567 : 0);
    const name = n % 40 === 0 ? longNames[(n / 40) % longNames.length | 0] : `${pick(first)} ${pick(last)}`;
    const pays = []; const full = fee * sem; const mode = n % 5;
    if (mode === 1) pays.push(Math.round(full / 2)); else if (mode === 2) pays.push(Math.round(full / 3), Math.round(full / 3)); else if (mode === 3) pays.push(full + 1500); else if (mode === 4) pays.push(full);
    out.push([name, `${pick(first)} ${pick(last)}`, `3${String(1000 + (n % 8000)).slice(0, 4)}-${String(1000000 + n * 7).slice(0, 7)}-${n % 10}`, prog[0], prog[1], prog[2], Array.from({ length: sem }, () => fee), pick(sessions), pick(statuses), pays]);
  }
  return out;
}

const people = [
  ["Ayesha Khan", "Muhammad Khan", "35202-1234567-8", "Matric", "matric", 4, [7500, 7500], "2026-autumn", "in_process", [4000]],
  ["Bilal Ahmed", "Ahmed Raza", "35201-7654321-1", "Intermediate (FA)", "intermediate", 4, [9000, 9000], "2026-autumn", "confirmed", [18000]],
  ["Sana Malik", "Malik Aslam", "35200-1112223-4", "BA", "bs-ba-bsc", 4, [12000, 12000], "2026-spring", "objection", [6500, 5000]],
  ["Hamza Tariq", "Tariq Mehmood", "35202-9998887-1", "BS Computer Science", "bs-hssc", 8, [24000, 24000], "2026-autumn", "in_process", [24000, 10000]],
  ["Zainab Fatima", "Fatima Hussain", "35201-4443332-0", "Matric", "matric", 4, [7500, 7500], "2026-spring", "confirmed", [15000, 7500]],
  ["Usman Ali", "Ali Akbar", "35203-5556667-9", "Associate Degree in Education", "associate-subject", 4, [10500, 10500], "2027-spring", "in_process", []],
  ["Maryam Noor", "Noor Ahmad", "35202-2223334-5", "BA", "bs-ba-bsc", 4, [12000, 12000], "2026-autumn", "cancelled", [5000]],
  ["Hassan Raza", "Raza Shah", "35204-8889990-2", "Intermediate (FA)", "intermediate", 4, [9000, 9000], "2026-autumn", "confirmed", [18000, 9000, 9000]],
].concat(generatedPeople()).map((p, i) => ({ i, name: p[0], father: p[1], cnic: p[2], programme: p[3], code: p[4], sems: p[5], fees: p[6], start: p[7], status: p[8], pays: p[9] }));

const students = people.map((p) => ({ id: uid(100 + p.i), full_name: p.name, father_name: p.father, cnic: p.cnic.replace(/-/g, ""), phone: `0300${String(1234500 + p.i).slice(-7)}`, whatsapp_mode: p.i % 3 === 2 ? "none" : "same_as_phone", whatsapp_number: null, email: p.i % 2 ? `student${p.i}@example.com` : null, address: "House 12, Street 4, Lahore", district_code: "lahore", tehsil: "Lahore City", referral_name: p.i % 2 ? "Imran" : null, referral_phone: null, notes: null, created_at: ts(40 - p.i), updated_at: ts(10), created_by: ME, version: 1 }));
const admissions = []; const fees = []; const payments = []; const allocs = []; const costs = [];
people.forEach((p) => {
  const aid = uid(200 + p.i);
  admissions.push({ id: aid, student_id: students[p.i].id, programme_code: p.code, programme_name: p.programme, delivery_mode: "odl", campus_code: null, semester_count: p.sems, start_session: p.start, status: p.status, cancel_reason: p.status === "cancelled" ? "student_request" : null, cancel_note: null, needs_check: p.i === 1 || (p.i > 8 && p.i % 11 === 0), checked_at: null, checked_by: null, confirmed_on: p.status === "confirmed" ? ago(12 + p.i) : null, submitted_on: ago(30 - p.i), aiou_student_id: p.status === "confirmed" ? `23-AIOU-${1000 + p.i}` : null, notes: null, discount_type: p.i === 3 ? "fixed" : null, discount_value: p.i === 3 ? 2000 : 0, created_at: ts(35 - p.i), updated_at: ts(5), created_by: ME, version: 1, students: { ...students[p.i] } });
  p.fees.forEach((f, k) => {
    const sess = k === 0 ? p.start : (p.start.endsWith("autumn") ? `${+p.start.slice(0, 4) + 1}-spring` : `${p.start.slice(0, 4)}-autumn`);
    const disc = p.i === 3 && k === 0 ? 2000 : 0;
    fees.push({ id: uid(300 + p.i * 10 + k), admission_id: aid, kind: "semester", semester_number: k + 1, session_code: sess, description: `Semester ${k + 1}`, student_fee: f, due_date: p.i === 2 && k === 0 ? ago(3) : null, created_at: ts(30), updated_at: ts(30), created_by: ME, version: 1, _disc: disc, _aid: aid });
  });
  let n = 0; p.pays.forEach((amt, k) => {
    n++; payments.push({ id: uid(400 + p.i * 10 + k), admission_id: aid, amount: amt, method: ["cash", "easypaisa", "bank_transfer"][k % 3], paid_on: ago(25 - k * 6 - p.i), receipt_no: `R-${2026}-${String(p.i * 10 + k + 1).padStart(4, "0")}`, receipt_seq: p.i * 10 + k + 1, note: null, paid_direct_to_aiou: false, proof_path: k === 0 && p.i % 2 === 0 ? "proof.jpg" : null, status: "posted", void_reason: null, voided_at: null, voided_by: null, created_at: ts(25 - k * 6 - p.i), updated_at: ts(1), created_by: ME });
  });
});
// allocate payments oldest-fee-first
const feeStatus = []; const ledger = []; const balances = []; const money = []; const list = [];
admissions.forEach((a) => {
  const myFees = fees.filter((f) => f.admission_id === a.id); const myPays = payments.filter((p) => p.admission_id === a.id);
  const left = Object.fromEntries(myFees.map((f) => [f.id, f.student_fee - f._disc]));
  let credit = 0;
  myPays.forEach((p) => { let r = p.amount; myFees.forEach((f) => { const take = Math.min(r, left[f.id]); if (take > 0) { allocs.push({ payment_id: p.id, fee_item_id: f.id, amount: take }); left[f.id] -= take; r -= take; } }); credit += r; });
  let totalDue = 0, paidTotal = 0;
  myFees.forEach((f, k) => {
    const due = f.student_fee - f._disc; const paid = due - left[f.id]; totalDue += due; paidTotal += paid;
    const started = f.session_code <= "2026-autumn";
    feeStatus.push({ fee_item_id: f.id, admission_id: a.id, kind: "semester", semester_number: f.semester_number, session_code: f.session_code, description: f.description, student_fee: f.student_fee, discount_applied: f._disc, amount_due: due, paid, remaining: due - paid, created_at: f.created_at, is_due: started || (f.due_date && f.due_date <= ago(0)), due_date: f.due_date });
    costs.push({ fee_item_id: f.id, aiou_fee: Math.round(f.student_fee * 0.7), aiou_fee_confirmed: a.status === "confirmed", aiou_paid_on: null, aiou_challan_no: null, aiou_proof_path: null, created_at: ts(30), updated_at: ts(30), version: 1, _desc: f.description, _sess: f.session_code, _aid: a.id, _fid: f.id });
  });
  let run = 0; myPays.forEach((p) => { run += p.amount; ledger.push({ payment_id: p.id, admission_id: a.id, receipt_no: p.receipt_no, paid_on: p.paid_on, method: p.method, amount: p.amount, status: "posted", void_reason: null, note: null, paid_direct_to_aiou: false, admissions: { programme_name: a.programme_name, students: { full_name: students.find((x) => x.id === a.student_id).full_name } }, has_proof: !!p.proof_path, proof_path: p.proof_path, paid_running: run, balance_after: Math.max(totalDue - run, 0), created_at: p.created_at, created_by: ME }); });
  const aiou = myFees.reduce((s, f) => s + Math.round(f.student_fee * 0.7), 0);
  balances.push({ admission_id: a.id, total_fees: myFees.reduce((s, f) => s + f.student_fee, 0), total_discount: myFees.reduce((s, f) => s + f._disc, 0), total_due: totalDue, paid_total: paidTotal + credit, paid_direct_to_aiou: 0, paid_to_office: paidTotal + credit, balance_due: totalDue - paidTotal, credit });
  money.push({ admission_id: a.id, total_fees: balances.at(-1).total_fees, total_discount: balances.at(-1).total_discount, total_due: totalDue, aiou_total: ROLE === "owner" ? aiou : null, commission: ROLE === "owner" ? totalDue - aiou : null, aiou_fee_missing: ROLE === "owner" ? 0 : null, aiou_fee_unconfirmed: ROLE === "owner" ? (a.status === "confirmed" ? 0 : myFees.length) : null });
  const st = students.find((s) => s.id === a.student_id);
  list.push({ admission_id: a.id, student_id: a.student_id, student_name: st.full_name, father_name: st.father_name, cnic: st.cnic, phone: st.phone, programme_code: a.programme_code, programme_name: a.programme_name, delivery_mode: "odl", campus_code: null, semester_count: a.semester_count, start_session: a.start_session, status: a.status, needs_check: a.needs_check, checked_at: null, created_at: a.created_at, total_due: totalDue, paid_total: paidTotal + credit, balance_due: totalDue - paidTotal, credit });
});
const nm = (a) => students.find((s) => s.id === a.student_id).full_name;
const attention = {
  attention_balances: list.filter((l) => l.balance_due > 0 && l.status !== "cancelled").map((l) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, phone: l.phone, programme_name: l.programme_name, due_now: Math.min(l.balance_due, 9000), items_due: 1, balance_due: l.balance_due, overdue_amount: l.student_name === "Sana Malik" ? 5500 : 0, overdue_since: l.student_name === "Sana Malik" ? ago(3) : null })),
  attention_next_year: [{ admission_id: admissions[0].id, student_id: admissions[0].student_id, student_name: "Ayesha Khan", phone: students[0].phone, programme_name: "Matric", next_session: "2027-autumn", sessions_away: 1, billed_semesters: 2, semester_count: 4 }],
  attention_objections: [{ objection_id: uid(900), admission_id: admissions[2].id, student_id: admissions[2].student_id, student_name: "Sana Malik", programme_name: "BA", objected_on: ago(4), days_open: 4, note: "CNIC copy unclear" }],
  attention_unchecked: [{ admission_id: admissions[1].id, student_id: admissions[1].student_id, student_name: "Bilal Ahmed", programme_name: "Intermediate (FA)", confirmed_on: ago(13) }],
  attention_no_news: [{ admission_id: admissions[0].id, student_id: admissions[0].student_id, student_name: "Ayesha Khan", programme_name: "Matric", waiting_since: ago(12), days_waiting: 12 }],
  attention_advance: [{ admission_id: admissions[5].id, student_id: admissions[5].student_id, student_name: "Usman Ali", programme_name: "Associate Degree in Education", start_session: "2027-spring" }],
  attention_followups: [{ follow_up_id: uid(980), admission_id: admissions[0].id, student_id: admissions[0].student_id, student_name: "Ayesha Khan", programme_name: "Matric", note: "Called, will pay on Friday", due_on: ago(1), days_late: 1, phone: students[0].phone }],
  attention_aiou_fees: ROLE === "owner" ? [{ admission_id: admissions[3].id, student_id: admissions[3].student_id, student_name: "Hamza Tariq", programme_name: "BS Computer Science", aiou_fee_missing: 0, aiou_fee_unconfirmed: 2 }] : [],
};
if (ROWS) {
  // Long work queues, so the dashboard's "and N more" and "See all" paths are exercised.
  const some = (pred, n) => list.filter(pred).slice(0, n);
  attention.attention_objections = some((l) => l.status === "objection", 40).map((l, k) => ({ objection_id: uid(5000 + k), admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, programme_name: l.programme_name, objected_on: ago(2 + (k % 30)), days_open: 2 + (k % 30), note: "CNIC copy unclear, upload a clearer scan of the front and back of the card" }));
  attention.attention_unchecked = some((l) => l.needs_check, 40).map((l, k) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, programme_name: l.programme_name, confirmed_on: ago(1 + (k % 20)) }));
  attention.attention_no_news = some((l) => l.status === "in_process", 40).map((l, k) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, programme_name: l.programme_name, waiting_since: ago(11 + (k % 30)), days_waiting: 11 + (k % 30) }));
  attention.attention_advance = some((l) => l.status === "advance", 40).map((l) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, programme_name: l.programme_name, start_session: l.start_session }));
  attention.attention_next_year = some((l) => l.semester_count > 2 && l.status === "confirmed", 40).map((l) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, phone: l.phone, programme_name: l.programme_name, next_session: "2027-autumn", sessions_away: 1, billed_semesters: 2, semester_count: l.semester_count }));
  if (ROLE === "owner") attention.attention_aiou_fees = some((l) => l.status === "confirmed", 40).map((l) => ({ admission_id: l.admission_id, student_id: l.student_id, student_name: l.student_name, programme_name: l.programme_name, aiou_fee_missing: 0, aiou_fee_unconfirmed: 2 }));
}
const cats = [["Fuel", "expense"], ["Internet", "expense"], ["Tea and snacks", "expense"], ["Typing and printing", "income"], ["Other", "income"]].map((c, i) => ({ id: uid(700 + i), name: c[0], kind: c[1], is_active: true, created_at: ts(50), updated_at: ts(50) }));
const entries = [[0, 1800, "expense", 2], [1, 3500, "expense", 5], [3, 1200, "income", 3], [2, 600, "expense", 8], [4, 2500, "income", 11]].map((e, i) => ({ id: uid(800 + i), category_id: cats[e[0]].id, kind: e[2], amount: e[1], entry_date: ago(e[3]), note: null, status: "posted", void_reason: null, voided_at: null, voided_by: null, created_at: ts(e[3]), created_by: ME, ledger_categories: { name: cats[e[0]].name } }));
if (ROWS) {
  const r = rng(7);
  const notes = ["Paid the printing shop", "Monthly internet bill for the office", null, "Typing 40 pages for a student, two copies", null];
  for (let k = 0; k < Math.min(ROWS * 2, 3000); k++) {
    const c = cats[k % cats.length];
    entries.push({ id: uid(20000 + k), category_id: c.id, kind: c.kind, amount: 200 + Math.floor(r() * 9000), entry_date: ago(k % 300), note: notes[k % notes.length], status: k % 23 === 0 ? "voided" : "posted", void_reason: k % 23 === 0 ? "Entered twice" : null, voided_at: null, voided_by: null, created_at: ts(k % 300), created_by: ME, ledger_categories: { name: c.name } });
  }
}
const months = [0, 1, 2].map((k) => { const d = new Date(today.getFullYear(), today.getMonth() - k, 1); return { month_start: iso(d), commission_earned: ROLE === "owner" ? 18000 - k * 4000 : null, commission_unknown: 0, collected: 120000 - k * 30000, other_income: 3700 - k * 900, expenses: 5900 - k * 1200, net: ROLE === "owner" ? 15800 - k * 3000 : null, still_to_collect: 96400 }; });
const audit = Array.from({ length: ROWS ? Math.min(ROWS * 2, 3000) : 12 }, (_, i) => ({ id: 1000 + i, table_name: ["payments", "admissions", "students", "fee_items"][i % 4], record_id: uid(400 + i), action: ["INSERT", "UPDATE"][i % 2], actor_id: ME, occurred_at: ts(i), old_row: null, new_row: { amount: 4000, status: "posted" } }));
const docs = [{ id: uid(950), student_id: students[0].id, category: "photo", storage_path: "students/x/photo.png", original_name: "cnic.jpg", other_name: null, mime_type: "image/jpeg", size_bytes: 210000, created_at: ts(20), created_by: ME, replaced_at: null }, { id: uid(951), student_id: students[0].id, category: "other", storage_path: "students/x/cert.pdf", original_name: "matric-certificate.pdf", other_name: "Certificate: Matric", mime_type: "application/pdf", size_bytes: 88000, created_at: ts(18), created_by: ME, replaced_at: null }];
const DB = {
  profiles: [{ id: OWNER, full_name: "Bilal Ahmed", role: "owner", is_active: true, phone: "03001234567", created_at: ts(90), updated_at: ts(90) }, ...(ROLE === "none" ? [] : [{ id: ASSIST, full_name: "Sara Yousaf", role: "assistant", is_active: ROLE !== "off", phone: null, created_at: ts(60), updated_at: ts(60) }])],
  settings: [{ id: true, business_name: "Naeem Education Desk", teacher_name: "Muhammad Naeem", teacher_phone: "03001234567", no_news_days: 10, assistant_can_see_commission: false, ...BACKUP_STATE, storage_limit_mb: 1024, created_at: ts(90), updated_at: ts(1) }],
  students, admissions, fee_items: fees.map(({ _disc, _aid, ...f }) => f), payments, payment_allocations: allocs, payment_ledger: ledger, fee_item_status: feeStatus, admission_balances: balances, admission_money: money, admission_list: list,
  // One row per admission and month, like the real view: the whole commission lands in the confirmation month here.
  admission_commission_by_month: admissions.filter((a) => a.status === "confirmed" && a.confirmed_on).map((a) => { const m = money.find((x) => x.admission_id === a.id); return { admission_id: a.id, month: String(a.confirmed_on).slice(0, 7) + "-01", counted_on: a.confirmed_on, student_total: m?.total_due ?? 0, aiou_total: m?.aiou_total ?? 0, fees_missing: 0, commission: m?.commission ?? null }; }),
  semester_costs: costs.map(({ _desc, _sess, _aid, _fid, ...c }) => c), objections: [{ id: uid(900), admission_id: admissions[2].id, objected_on: ago(4), note: "CNIC copy unclear", resolved_at: null, resolved_by: null, previous_status: "in_process", created_at: ts(4), created_by: ME }],
  student_education: [{ id: uid(960), student_id: students[0].id, level: "matric", degree_name: "Science", institute: "BISE Lahore", roll_no: "123456", passing_year: 2022, obtained_marks: 850, total_marks: 1100, grade: "A", document_id: uid(951), created_at: ts(18), updated_at: ts(18), created_by: ME }], refunds: [], ledger_categories: cats, ledger_entries: entries, audit_log: audit, documents: docs, voucher_snapshots: [], student_credentials: [], follow_ups: [], session_deadlines: [{ id: uid(970), session_code: "2027-spring", admissions_close_on: new Date(Date.now() + 9 * 86400e3).toISOString().slice(0, 10), fees_close_on: null }], app_errors: [{ id: 1, occurred_at: new Date(Date.now() - 3600e3).toISOString(), route: "/admissions/[id]", kind: "render", message: "TypeError: Cannot read properties of undefined", digest: "1234567890" }], ...attention,
};
// fee_items embedded semester_costs for the AIOU fee section
DB.fee_items = DB.fee_items.map((f) => ({ ...f, semester_costs: costs.filter((c) => c._fid === f.id).map(({ _desc, _sess, _aid, _fid, ...c }) => c) }));

const secret = "screenshot-secret";
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
function jwt() { const h = b64({ alg: "HS256", typ: "JWT" }); const now = Math.floor(Date.now() / 1000); const p = b64({ iss: `${MOCK_URL}/auth/v1`, sub: ME, aud: "authenticated", role: "authenticated", email: ROLE === "owner" ? OWNER_EMAIL : ASSIST_EMAIL, iat: now, exp: now + 86400 * 30, session_id: uid(1), aal: "aal1", amr: [{ method: "password", timestamp: now }], is_anonymous: false }); const sig = crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url"); return `${h}.${p}.${sig}`; }
const user = () => ({ id: ME, aud: "authenticated", role: "authenticated", email: ROLE === "owner" ? OWNER_EMAIL : ASSIST_EMAIL, app_metadata: {}, user_metadata: {}, created_at: ts(90), is_anonymous: false });
const session = () => ({ access_token: jwt(), token_type: "bearer", expires_in: 86400 * 30, expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: "mock-refresh", user: user() });

// Enrolment drafts can be written, so the draft flow can be clicked through for real.
// It mirrors the table's rules: no secrets, at most 20 live drafts, version goes up on every change,
// and a change that quotes an old version matches nothing. Test switches live under /__control.
DB.enrolment_drafts = [];
const control = { fail: false, limiter: false, delay: 0 };
// Rate limit counter (the real one is public.hit_rate_limit). Off by default so the other scripts,
// which sign in many times from one address, are not throttled; scripts/rate-limit-e2e.mjs turns it on.
const rateBuckets = new Map();
function hitRateLimit(bucket, limit, windowSeconds) {
  if (!control.limiter) return [{ allowed: true, remaining: limit, retry_after: 0 }];
  const nowS = Date.now() / 1000;
  const start = Math.floor(nowS / windowSeconds) * windowSeconds;
  const key = `${bucket}|${start}`;
  const hits = (rateBuckets.get(key) ?? 0) + 1;
  rateBuckets.set(key, hits);
  const allowed = hits <= limit;
  return [{ allowed, remaining: Math.max(limit - hits, 0), retry_after: allowed ? 0 : Math.max(Math.ceil(start + windowSeconds - nowS), 1) }];
}

function match(row, key, expr) {
  const [op, ...rest] = expr.split("."); const val = rest.join("."); const cell = key.includes(".") ? key.split(".").reduce((o, part) => (o == null ? o : o[part]), row) : row[key];
  if (op === "eq") return String(cell) === val; if (op === "neq") return String(cell) !== val;
  if (op === "in") return val.replace(/^\(|\)$/g, "").split(",").map((x) => x.replace(/^"|"$/g, "")).includes(String(cell));
  if (op === "is") return val === "null" ? cell === null || cell === undefined : String(cell) === val;
  if (op === "gte") return String(cell) >= val; if (op === "lte") return String(cell) <= val; if (op === "gt") return String(cell) > val; if (op === "lt") return String(cell) < val;
  if (op === "ilike" || op === "like") return String(cell ?? "").toLowerCase().includes(val.replace(/%/g, "").toLowerCase());
  return true;
}
const handle = (req, res) => {
  const url = new URL(req.url, "http://x"); const path = url.pathname;
  const send = (code, body, headers = {}) => { res.writeHead(code, { "content-type": "application/json", ...headers }); res.end(body === undefined ? "" : JSON.stringify(body)); };
  let buf = ""; req.on("data", (c) => (buf += c)); req.on("end", () => {
    if (path.startsWith("/__control/")) {
      const [, , what, arg] = path.split("/");
      if (what === "fail") { control.fail = arg === "on"; return send(200, control); }
      if (what === "bump") { const d = DB.enrolment_drafts.find((x) => x.id === arg); if (d) { d.version += 1; d.updated_at = new Date().toISOString(); d.title = d.title + " (other tab)"; } return send(200, d ?? null); }
      if (what === "drafts") return send(200, DB.enrolment_drafts);
      if (what === "fill") { const n = Number(arg) || 0; for (let i = 0; i < n; i++) DB.enrolment_drafts.push({ id: crypto.randomUUID(), owner_id: ME, student_id: null, title: "Filler " + i, step: 0, data: { fullName: "Filler " + i }, version: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), expires_at: new Date(Date.now() + 30 * 864e5).toISOString() }); return send(200, { count: DB.enrolment_drafts.length }); }
      if (what === "delay") { control.delay = Math.min(Math.max(Number(arg) || 0, 0), 10000); return send(200, control); }
      if (what === "limiter") { control.limiter = arg === "on"; if (arg === "reset") rateBuckets.clear(); return send(200, control); }
      if (what === "reset") { DB.enrolment_drafts.length = 0; control.fail = false; return send(200, {}); }
      return send(404, {});
    }
    if (path === "/rest/v1/enrolment_drafts" && ["POST", "PATCH", "DELETE"].includes(req.method)) {
      if (control.fail) return send(503, { message: "Service unavailable" });
      const nowIso = new Date().toISOString();
      const asObject = (req.headers["accept"] || "").includes("vnd.pgrst.object");
      const filtered = () => { let rows = DB.enrolment_drafts; for (const [k, v] of url.searchParams) { if (["select", "columns"].includes(k)) continue; rows = rows.filter((r) => match(r, k, v)); } return rows; };
      const reply = (rows, code) => (asObject ? (rows[0] ? send(code, rows[0]) : send(406, { code: "PGRST116", message: "no rows", details: "", hint: "" })) : send(code, rows));
      let body = {}; try { body = JSON.parse(buf || "{}"); } catch {}
      if (req.method === "POST") {
        const data = body.data ?? {};
        if (["lmsPassword", "cmsPassword", "firstPaymentProof", "studentPhoto"].some((k) => k in data)) return send(400, { code: "23514", message: 'new row for relation "enrolment_drafts" violates check constraint "enrolment_drafts_no_secrets"', details: null, hint: null });
        if (DB.enrolment_drafts.filter((d) => d.expires_at > nowIso).length >= 20) return send(400, { code: "P0001", message: "You already have 20 drafts. Delete one first.", details: null, hint: null });
        const row = { id: crypto.randomUUID(), owner_id: ME, student_id: body.student_id ?? null, title: body.title ?? "", step: body.step ?? 0, data, version: 1, created_at: nowIso, updated_at: nowIso, expires_at: new Date(Date.now() + 30 * 864e5).toISOString() };
        DB.enrolment_drafts.push(row); return reply([row], 201);
      }
      if (req.method === "PATCH") {
        const rows = filtered();
        for (const r of rows) { Object.assign(r, body, { version: r.version + 1, updated_at: nowIso, expires_at: new Date(Date.now() + 30 * 864e5).toISOString() }); }
        return reply(rows, 200);
      }
      const gone = filtered(); DB.enrolment_drafts = DB.enrolment_drafts.filter((r) => !gone.includes(r)); return send(204);
    }
    if (path === "/auth/v1/token") {
      // Like the real service, refuse an email that is not one of the two accounts it knows.
      let login = {}; try { login = JSON.parse(buf || "{}"); } catch {}
      const known = [OWNER_EMAIL, ASSIST_EMAIL].map((e) => e.toLowerCase());
      if (login.email && !known.includes(String(login.email).toLowerCase())) return send(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
      return send(200, session());
    }
    if (path === "/auth/v1/user") return send(200, user());
    if (path === "/auth/v1/logout") return send(204);
    if (req.method === "POST" && path.startsWith("/storage/v1/object/sign/")) {
      let paths = []; try { paths = JSON.parse(buf).paths ?? []; } catch {}
      return send(200, paths.map((p) => ({ path: p, signedURL: "/object/sign/documents/" + p + "?token=t", error: null })));
    }
    if ((req.method === "POST" || req.method === "PUT") && path.startsWith("/storage/v1/object/") && !path.startsWith("/storage/v1/object/sign/")) {
      // An upload: the real service answers with the stored path as JSON.
      return send(200, { Id: uid(990), Key: path.replace("/storage/v1/object/", "") });
    }
    if (path.startsWith("/storage/v1/object/")) {
      // A small picture or a one-page PDF, so previews and downloads can be tried.
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAEklEQVR4nGP8z8Dwn4EIwDiqEAAmUQIBzgYtMQAAAABJRU5ErkJggg==", "base64");
      const pdf = Buffer.from("%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
      const isPdf = path.endsWith(".pdf") || path.includes("pdf");
      res.writeHead(200, { "content-type": isPdf ? "application/pdf" : "image/png" }); return res.end(isPdf ? pdf : png);
    }
    if (path.startsWith("/auth/v1/")) return send(200, {});
    if (path.startsWith("/rest/v1/rpc/")) { const fn = path.split("/").pop(); if (fn === "hit_rate_limit") { let a = {}; try { a = JSON.parse(buf || "{}"); } catch {} return send(200, hitRateLimit(String(a.p_bucket), Number(a.p_limit), Number(a.p_window_seconds))); } if (fn === "dashboard_by_month") return send(200, months); if (fn === "suggest_fees") return send(200, []); if (fn === "storage_status") return send(200, { files_bytes: STORAGE_BYTES, files_count: STORAGE_BYTES === 0 ? 0 : 412, db_bytes: 38 * MB, limit_bytes: 1024 * MB });
      if (fn === "add_document") {
        // Same rule as the database function: a new file of the same kind replaces the current one.
        let a = {}; try { a = JSON.parse(buf || "{}"); } catch {}
        const same = (d) => d.student_id === a.p_student_id && d.category === a.p_category && (a.p_category !== "other" || d.other_name === a.p_other_name);
        for (const d of DB.documents) if (same(d) && d.replaced_at === null) d.replaced_at = new Date().toISOString();
        DB.documents.push({ id: uid(970 + DB.documents.length), student_id: a.p_student_id, category: a.p_category, storage_path: a.p_storage_path, original_name: a.p_original_name, other_name: a.p_other_name ?? null, mime_type: a.p_mime_type, size_bytes: a.p_size_bytes, created_at: new Date().toISOString(), created_by: ME, replaced_at: null });
        return send(200, null);
      }
      if (fn === "update_admission_details" || fn === "correct_admission_programme") {
        // Same rules as the database functions, for the browser checks.
        let a = {}; try { a = JSON.parse(buf || "{}"); } catch {}
        const adm = DB.admissions.find((r) => r.id === a.p_admission_id);
        if (!adm) return send(400, { code: "P0001", message: "Admission not found." });
        if (fn === "update_admission_details") {
          const id = String(a.p_aiou_student_id ?? "").trim();
          if (id.length > 40) return send(400, { code: "P0001", message: "The AIOU student ID is too long." });
          adm.aiou_student_id = id === "" ? null : id; adm.submitted_on = a.p_submitted_on ?? null;
        } else {
          if (ROLE !== "owner") return send(403, { code: "42501", message: "Only the owner can correct the programme." });
          Object.assign(adm, { programme_code: a.p_programme_code, programme_name: a.p_programme_name, delivery_mode: a.p_delivery_mode, campus_code: a.p_campus_code ?? null, start_session: a.p_start_session });
        }
        return send(200, adm);
      }
      if (fn === "set_session_deadlines") {
        let a = {}; try { a = JSON.parse(buf || "{}"); } catch {}
        const row = { id: uid(970), session_code: a.p_session, admissions_close_on: a.p_admissions_close_on ?? null, fees_close_on: a.p_fees_close_on ?? null };
        DB.session_deadlines = DB.session_deadlines.filter((r) => r.session_code !== row.session_code).concat(row);
        return send(200, row);
      }
      if (fn === "report_collections") {
        return send(200, [
          { kind: "assistant", label: "Owner", payments: 6, collected: 41000 },
          { kind: "assistant", label: "Sana Ali", payments: 3, collected: 12500 },
          { kind: "programme", label: "Matric", payments: 5, collected: 30500 },
          { kind: "programme", label: "BS Computer Science", payments: 4, collected: 23000 },
        ]);
      }
      if (fn === "add_follow_up" || fn === "complete_follow_up" || fn === "remove_document") {
        let a = {}; try { a = JSON.parse(buf || "{}"); } catch {}
        if (fn === "add_follow_up") {
          const note = String(a.p_note ?? "").trim();
          if (note === "") return send(400, { code: "P0001", message: "Write a short note." });
          const row = { id: uid(990 + DB.follow_ups.length), admission_id: a.p_admission_id, note, due_on: a.p_due_on ?? null, done_at: null, done_by: null, created_by: ME, created_at: new Date().toISOString() };
          DB.follow_ups.push(row); return send(200, row);
        }
        if (fn === "complete_follow_up") {
          const row = DB.follow_ups.find((r) => r.id === a.p_follow_up_id && r.done_at === null);
          if (!row) return send(400, { code: "P0001", message: "This follow-up is already done or does not exist." });
          row.done_at = new Date().toISOString(); row.done_by = ME; return send(200, row);
        }
        const doc = DB.documents.find((r) => r.id === a.p_document_id && r.replaced_at === null);
        if (!doc) return send(400, { code: "P0001", message: "This document was already removed or does not exist." });
        doc.replaced_at = new Date().toISOString(); return send(200, doc);
      }
      if (fn === "ledger_totals") {
        // Same rule as the database function: posted entries only, optional date range.
        let a = {}; try { a = JSON.parse(buf || "{}"); } catch {}
        const rows = DB.ledger_entries.filter((e) => e.status === "posted" && (!a.p_from || e.entry_date >= a.p_from) && (!a.p_to || e.entry_date < a.p_to));
        const sum = (kind) => rows.filter((e) => e.kind === kind).reduce((t, e) => t + e.amount, 0);
        return send(200, [{ income: sum("income"), expense: sum("expense") }]);
      } return send(404, { code: "PGRST202", message: `The stand-in has no function called ${fn}. Add it to scripts/stand-in/server.mjs.` }); }
    if (path.startsWith("/rest/v1/")) {
      const name = path.split("/").pop(); let rows = DB[name];
      if (!rows) { console.log("mock: unknown table", name); rows = []; }
      for (const [k, v] of url.searchParams) { if (["select", "order", "limit", "offset", "columns"].includes(k)) continue; if (k === "or" || k === "and") continue; rows = rows.filter((r) => match(r, k, v)); }
      const total = rows.length; const off = Number(url.searchParams.get("offset") || 0); const lim = url.searchParams.get("limit"); rows = rows.slice(off, lim ? off + Number(lim) : undefined);
      const range = req.headers["range"]; if (range && /^\d+-\d+$/.test(range)) { const [a, b] = range.split("-").map(Number); rows = DB[name] ? rows.slice(0, 0).concat((DB[name] || []).slice(a, b + 1)) : rows; }
      const headers = { "content-range": `${total ? `0-${total - 1}` : "*"}/${total}` };
      if (req.method === "HEAD") return send(200, undefined, headers);
      if ((req.headers["accept"] || "").includes("vnd.pgrst.object")) return rows[0] ? send(200, rows[0], headers) : send(406, { code: "PGRST116", message: "no rows", details: "", hint: "" });
      return send(200, rows, headers);
    }
    send(404, { message: "not mocked" });
  });
};
// /__control/delay/<ms> slows every data request, to see how pages behave while data is still on its way.
http.createServer((req, res) => {
  if (control.delay > 0 && req.url.startsWith("/rest/")) setTimeout(() => handle(req, res), control.delay);
  else handle(req, res);
}).listen(PORT, () => console.log(`stand-in Supabase on ${PORT} as ${ROLE}, ${students.length} students`));
