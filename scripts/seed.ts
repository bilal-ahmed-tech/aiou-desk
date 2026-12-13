/**
 * Demo data for AIOU Desk. Run with: pnpm seed -- --yes
 *
 * Every row is made through the same database functions the app uses (enrol_student,
 * record_payment, add_year_fees, add_objection, resolve_objection, set_admission_status,
 * record_refund, set_fee_due_date), so the demo data always follows the real rules: first
 * year only, payments fill the oldest fee first, credit carries forward, and so on.
 *
 * It signs in as the OWNER with SEED_EMAIL and SEED_PASSWORD (put them in .env.local).
 * It does not need the service role key. A student whose CNIC (starts with 99900) already
 * exists is skipped, so running it twice adds nothing twice.
 *
 * The app never deletes records, so there is no clear script. To start again on a
 * development project, reset the database (pnpm db:reset) or use a fresh project.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../db/types/database.types";
import { PROGRAMMES } from "../src/data/programmes";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: use the variables already in the environment.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const email = process.env.SEED_EMAIL;
const password = process.env.SEED_PASSWORD;

if (!process.argv.includes("--yes")) {
  console.error(`This adds demo students, payments and objections to ${url ?? "your project"}.`);
  console.error("Run it only on a development project. Add --yes to go ahead.");
  process.exit(1);
}
if (!url || !key || !email || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SEED_EMAIL and SEED_PASSWORD.");
  process.exit(1);
}

const supabase = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

type Method = Database["public"]["Enums"]["payment_method"];

function iso(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

function must<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (result.error !== null) throw new Error(`${what}: ${result.error.message}`);
  if (result.data === null || result.data === undefined) throw new Error(`${what}: no data`);
  return result.data;
}

function programme(groupCode: string): { code: string; name: string } {
  const found = PROGRAMMES.find((p) => p.groupCode === groupCode && !("retired" in p && p.retired));
  if (found === undefined) throw new Error(`No programme in group ${groupCode}`);
  return { code: found.code, name: found.fullName };
}

interface Scenario {
  cnic: string;
  name: string;
  father: string;
  phone: string;
  group: string;
  semesters: number;
  session: string;
  fees: number[];
  aiou?: number[];
  discount?: { type: "fixed" | "percent"; value: number };
  referral?: string;
  /** What happens after enrolment. */
  run: (admissionId: string, studentId: string) => Promise<void>;
}

async function pay(admissionId: string, amount: number, method: Method, daysAgo: number, direct = false) {
  must(
    await supabase.rpc("record_payment", {
      p_admission_id: admissionId,
      p_amount: amount,
      p_method: method,
      p_paid_on: iso(-daysAgo),
      p_paid_direct_to_aiou: direct,
    }),
    "payment",
  );
}

type Degree = Omit<Database["public"]["Tables"]["student_education"]["Insert"], "student_id">;

async function degrees(studentId: string, rows: Degree[]) {
  const result = await supabase.from("student_education").insert(rows.map((r) => ({ ...r, student_id: studentId })));
  if (result.error) throw new Error(`education: ${result.error.message}`);
}

const SCENARIOS: Scenario[] = [
  {
    cnic: "9990000000001", name: "Ayesha Khan", father: "Muhammad Khan", phone: "03001110001",
    group: "matric", semesters: 2, session: "2026-autumn", fees: [7500, 7500], aiou: [3000, 3000],
    run: async (a, s) => {
      await pay(a, 7500, "cash", 40);
      await pay(a, 7500, "easypaisa", 10);
      must(await supabase.rpc("set_admission_status", { p_admission_id: a, p_status: "confirmed" }), "confirm");
      await degrees(s, [
        { level: "matric", degree_name: "Science", institute: "BISE Lahore", passing_year: 2024, obtained_marks: 850, total_marks: 1100, grade: "A" },
      ]);
    },
  },
  {
    cnic: "9990000000002", name: "Bilal Ahmed", father: "Rashid Ahmed", phone: "03001110002",
    group: "intermediate", semesters: 4, session: "2026-autumn", fees: [8000, 8000], aiou: [3500, 3500],
    run: async (a, s) => {
      await pay(a, 5000, "cash", 6);
      const fee = must(
        await supabase.from("fee_items").select("id").eq("admission_id", a).eq("semester_number", 1).single(),
        "fee lookup",
      );
      must(await supabase.rpc("set_fee_due_date", { p_fee_item_id: fee.id, p_due_date: iso(14) }), "due date");
      await degrees(s, [
        { level: "matric", institute: "BISE Gujranwala", passing_year: 2022, obtained_marks: 780, total_marks: 1100 },
      ]);
    },
  },
  {
    cnic: "9990000000003", name: "Sana Malik", father: "Tariq Malik", phone: "03001110003",
    group: "bs-ba-bsc", semesters: 8, session: "2025-autumn", fees: [9000, 9000], aiou: [4000, 4000],
    run: async (a, s) => {
      await pay(a, 18000, "abl", 90);
      await pay(a, 4000, "jazzcash", 20); // more than the fees: kept as credit
      must(
        await supabase.rpc("add_year_fees", { p_admission_id: a, p_student_fees: [9500, 9500], p_aiou_fees: [4200, 4200] }),
        "next year",
      );
      await degrees(s, [
        { level: "matric", institute: "BISE Lahore", passing_year: 2020, obtained_marks: 900, total_marks: 1100, grade: "A+" },
        { level: "intermediate", degree_name: "FA", institute: "BISE Lahore", passing_year: 2022, obtained_marks: 760, total_marks: 1100, grade: "B" },
      ]);
    },
  },
  {
    cnic: "9990000000004", name: "Usman Tariq", father: "Tariq Hussain", phone: "03001110004",
    group: "intermediate", semesters: 4, session: "2025-autumn", fees: [7000, 7000],
    run: async (a) => { await pay(a, 14000, "cash", 120); }, // next year's fees not entered yet
  },
  {
    cnic: "9990000000005", name: "Hira Noor", father: "Noor Muhammad", phone: "03001110005",
    group: "matric", semesters: 2, session: "2026-autumn", fees: [6500, 6500], referral: "Haji Sadiq",
    run: async () => undefined, // nothing paid yet
  },
  {
    cnic: "9990000000006", name: "Zain Abbas", father: "Abbas Ali", phone: "03001110006",
    group: "matric", semesters: 2, session: "2026-autumn", fees: [7000, 7000],
    run: async (a) => {
      await pay(a, 3000, "easypaisa", 5);
      must(await supabase.rpc("add_objection", { p_admission_id: a, p_note: "CNIC copy is not clear", p_objected_on: iso(-4) }), "objection");
    },
  },
  {
    cnic: "9990000000007", name: "Maryam Siddiqui", father: "Siddiq Ahmed", phone: "03001110007",
    group: "intermediate", semesters: 2, session: "2026-autumn", fees: [7200, 7200],
    run: async (a) => {
      await pay(a, 7200, "cash", 30);
      const first = must(await supabase.rpc("add_objection", { p_admission_id: a, p_note: "Photo too dark", p_objected_on: iso(-20) }), "objection 1");
      const second = must(await supabase.rpc("add_objection", { p_admission_id: a, p_note: "Father CNIC missing", p_objected_on: iso(-18) }), "objection 2");
      must(await supabase.rpc("resolve_objection", { p_objection_id: first.id, p_resolution: "fixed", p_note: "New photo sent and accepted" }), "close 1");
      must(await supabase.rpc("resolve_objection", { p_objection_id: second.id, p_resolution: "not_fixed", p_note: "Father has passed away; AIOU accepted the guardian's CNIC" }), "close 2");
    },
  },
  {
    cnic: "9990000000008", name: "Fahad Iqbal", father: "Iqbal Hussain", phone: "03001110008",
    group: "matric", semesters: 2, session: "2026-autumn", fees: [6800, 6800],
    run: async (a) => {
      await pay(a, 6000, "cash", 25);
      must(
        await supabase.rpc("set_admission_status", { p_admission_id: a, p_status: "cancelled", p_cancel_reason: "student_left", p_cancel_note: "Moved abroad" }),
        "cancel",
      );
      must(await supabase.rpc("record_refund", { p_admission_id: a, p_amount: 2000, p_method: "cash", p_returned_on: iso(-15), p_note: "Part of the fee returned" }), "refund");
    },
  },
  {
    cnic: "9990000000009", name: "Nimra Aslam", father: "Aslam Javed", phone: "03001110009",
    group: "intermediate", semesters: 2, session: "2026-autumn", fees: [7500, 7500], aiou: [3200, 3200],
    discount: { type: "percent", value: 10 },
    run: async (a) => { await pay(a, 6750, "one_link", 12, true); }, // paid straight to AIOU
  },
];

async function main() {
  const signedIn = await supabase.auth.signInWithPassword({ email: email as string, password: password as string });
  if (signedIn.error !== null) throw new Error(`Could not sign in: ${signedIn.error.message}`);
  const profile = must(
    await supabase.from("profiles").select("role").eq("id", signedIn.data.user.id).single(),
    "profile",
  );
  if (profile.role !== "owner") throw new Error("Sign in as the owner. The seed adds AIOU fees, which only the owner may enter.");

  let made = 0;
  for (const scenario of SCENARIOS) {
    const existing = await supabase.from("students").select("id").eq("cnic", scenario.cnic).maybeSingle();
    if (existing.data !== null) {
      console.warn(`Skipped ${scenario.name}: already there.`);
      continue;
    }
    const prog = programme(scenario.group);
    const admission = must(
      await supabase.rpc("enrol_student", {
        p_full_name: scenario.name,
        p_father_name: scenario.father,
        p_cnic: scenario.cnic,
        p_phone: scenario.phone,
        p_programme_code: prog.code,
        p_programme_name: prog.name,
        p_semester_count: scenario.semesters,
        p_start_session: scenario.session,
        p_student_fees: scenario.fees,
        ...(scenario.aiou ? { p_aiou_fees: scenario.aiou } : {}),
        ...(scenario.discount ? { p_discount_type: scenario.discount.type, p_discount_value: scenario.discount.value } : {}),
        ...(scenario.referral ? { p_referral_name: scenario.referral } : {}),
      }),
      `enrol ${scenario.name}`,
    );
    await scenario.run(admission.id, admission.student_id);
    made += 1;
    console.warn(`Added ${scenario.name}`);
  }

  const categories = must(await supabase.from("ledger_categories").select("id, kind, name").limit(20), "categories");
  const income = categories.find((c) => c.kind === "income");
  const expense = categories.find((c) => c.kind === "expense");
  if (made > 0 && income && expense) {
    must(await supabase.rpc("add_ledger_entry", { p_kind: "income", p_category_id: income.id, p_amount: 5000, p_entry_date: iso(-9), p_note: "Demo entry" }), "income");
    must(await supabase.rpc("add_ledger_entry", { p_kind: "expense", p_category_id: expense.id, p_amount: 1800, p_entry_date: iso(-3), p_note: "Demo entry" }), "expense");
  }
  console.warn(`Done. ${made} demo student(s) added.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
