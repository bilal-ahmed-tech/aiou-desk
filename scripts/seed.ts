/**
 * Seed script for AIOU Desk demo data
 * Run with: pnpm seed
 *
 * This script inserts comprehensive demo data:
 * - Students with all fields (name, CNIC, phone, address, district, tehsil, referral, etc.)
 * - Admissions (various programmes, statuses, sessions)
 * - Fee items (semester fees, AIOU fees)
 * - Payments (various methods, amounts, some voided)
 * - Objections (some resolved, some open)
 * - Refunds (cancelled admissions with money returned)
 * - Ledger entries (income, expenses)
 * - Ledger categories
 * - Settings update
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local explicitly
const envPath = resolve(process.cwd(), ".env.local");
try {
  const envContent = readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach((line) => {
    const [key, ...valueParts] = line.split("=");
    const value = valueParts.join("=");
    if (key && value && !key.startsWith("#")) {
      process.env[key.trim()] = value.trim();
    }
  });
} catch (e) {
  console.log("No .env.local found, using existing environment variables");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  console.error("The seed script requires SUPABASE_SERVICE_ROLE_KEY to bypass RLS.");
  process.exit(1);
}

// Use service role key to bypass RLS entirely
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  db: {
    schema: "public",
  },
});

// Constants
const TODAY = new Date().toISOString().split("T")[0];

// Helper: generate UUID
function uuid() {
  return crypto.randomUUID();
}

// Helper: Pakistan names and locations
const PAKISTAN_NAMES = [
  "Ahmed Khan", "Fatima Bibi", "Muhammad Ali", "Ayesha Siddiqui", "Imran Shah",
  "Zainab Ahmed", "Hassan Raza", "Sana Malik", "Bilal Hussain", "Maryam Khan",
  "Usman Ghani", "Khadija Ali", "Tariq Mehmood", "Saima Aziz", "Nasir Iqbal",
  "Rukhsana Parveen", "Fahad Khan", "Sadaf Javed", "Abdul Rehman", "Nadia Kausar",
];

const DISTRICTS = [
  "karachi-central", "karachi-east", "karachi-south", "karachi-west", "hyderabad",
  "lahore", "faisalabad", "rawalpindi", "multan", "gujranwala", "peshawar",
  "quetta", "islamabad", "sialkot", "sargodha",
];

const PROGRAMMES = [
  { code: "BA", name: "Bachelor of Arts" },
  { code: "BBA", name: "Bachelor of Business Administration" },
  { code: "BSCS", name: "Bachelor of Computer Science" },
  { code: "BEd", name: "Bachelor of Education" },
  { code: "MA", name: "Master of Arts" },
  { code: "MBA", name: "Master of Business Administration" },
  { code: "MCS", name: "Master of Computer Science" },
];

const SESSIONS = ["2024-spring", "2024-autumn", "2025-spring", "2025-autumn"];

const PAYMENT_METHODS = ["cash", "abl", "mcb", "jazzcash", "easypaisa", "upaisa"] as const;

const ADMISSION_STATUSES = ["advance", "in_process", "objection", "confirmed", "cancelled"] as const;

async function main() {
  // Get the owner ID from profiles (must be run after you've logged in at least once)
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "owner")
    .eq("is_active", true)
    .limit(1);

  const OWNER_ID = profiles?.[0]?.id;

  if (!OWNER_ID) {
    console.error("No active owner found in profiles. Please log in to the app first to create your profile.");
    process.exit(1);
  }

  console.log(`Using owner ID: ${OWNER_ID}`);

  // ============================================================================
  // 1. Check if already seeded
  // ============================================================================
  const { count: studentCount } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true });

  if (studentCount && studentCount > 0) {
    console.log(`Database already has ${studentCount} students. Skipping seed.`);
    console.log("To re-seed, delete all data first (truncate tables manually).");
    process.exit(0);
  }

  console.log("Starting seed...");

  // ============================================================================
  // 2. Ledger Categories
  // ============================================================================
  console.log("Creating ledger categories...");
  const categories = [
    { kind: "income", name: "Other work" },
    { kind: "income", name: "Assignments" },
    { kind: "income", name: "Printing" },
    { kind: "income", name: "Tuition" },
    { kind: "expense", name: "Office rent" },
    { kind: "expense", name: "Utilities" },
    { kind: "expense", name: "Transport" },
    { kind: "expense", name: "Supplies" },
    { kind: "expense", name: "Marketing" },
  ];

  for (const cat of categories) {
    await supabase.from("ledger_categories").insert(cat);
  }

  // ============================================================================
  // 3. Students (20 students with all fields)
  // ============================================================================
  console.log("Creating students...");
  const students: any[] = [];

  for (let i = 0; i < 20; i++) {
    const name = PAKISTAN_NAMES[i % PAKISTAN_NAMES.length] ?? "Student Khan";
    const [firstName = "Student", lastName = "Khan"] = name.split(" ");
    const cnic = `${String(50000 + i).padStart(5, "0")}${String(10000000 + i * 1234).padStart(8, "0")}`;
    const phone = `+92300${String(1000000 + i * 5678).slice(0, 7)}`;
    const district = DISTRICTS[i % DISTRICTS.length] ?? "lahore";
    const hasReferral = i < 10;

    const student = {
      id: uuid(),
      full_name: name,
      father_name: `${lastName} Khan`,
      cnic,
      phone,
      whatsapp_mode: i % 3 === 0 ? "different" : "same_as_phone",
      whatsapp_number: i % 3 === 0 ? `+92301${String(2000000 + i * 9012).slice(0, 7)}` : null,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
      district_code: district,
      tehsil: district === "karachi-central" ? "Gulshan" : district === "lahore" ? "Gulberg" : "Central",
      address: `House ${i + 1}, Street ${i + 2}, ${district.toUpperCase()}`,
      notes: i % 5 === 0 ? "Active student, punctual with payments" : null,
      referral_name: hasReferral ? PAKISTAN_NAMES[(i + 5) % PAKISTAN_NAMES.length] : null,
      referral_phone: hasReferral ? `+92302${String(3000000 + i * 3456).slice(0, 7)}` : null,
      created_by: OWNER_ID,
    };

    students.push(student);
  }

  const { error: studentsError } = await supabase.from("students").insert(students);
  if (studentsError) {
    console.error("Failed to insert students:", studentsError);
    process.exit(1);
  }
  console.log(`Created ${students.length} students`);

  // ============================================================================
  // 4. Admissions + Fee Items
  // ============================================================================
  console.log("Creating admissions and fee items...");
  const admissions: any[] = [];
  const feeItems: any[] = [];

  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const programme = PROGRAMMES[i % PROGRAMMES.length];
    const session = SESSIONS[i % SESSIONS.length];
    if (programme === undefined || session === undefined) continue;
    const status = ADMISSION_STATUSES[i % ADMISSION_STATUSES.length];
    const semesterCount = 2 + (i % 3); // 2-4 semesters
    const deliveryMode = i % 4 === 0 ? "face_to_face" : "odl";

    const admission = {
      id: uuid(),
      student_id: student.id,
      programme_code: programme.code,
      programme_name: programme.name,
      delivery_mode: deliveryMode,
      campus_code: deliveryMode === "face_to_face" ? "main" : null,
      start_session: session,
      semester_count: semesterCount,
      status,
      discount_type: i % 10 === 0 ? "percent" : null,
      discount_value: i % 10 === 0 ? 10 : 0,
      aiou_student_id: `AIOU-${10000 + i}`,
      needs_check: status === "confirmed" && i % 3 === 0,
      checked_by: status === "confirmed" && i % 3 === 0 ? OWNER_ID : null,
      checked_at: status === "confirmed" && i % 3 === 0 ? new Date().toISOString() : null,
      submitted_on: new Date(Date.now() - i * 86400000 * 30).toISOString().split("T")[0],
      confirmed_on: status === "confirmed" ? new Date(Date.now() - i * 86400000 * 15).toISOString().split("T")[0] : null,
      cancel_reason: status === "cancelled" ? (i % 2 === 0 ? "student_left" : "changed_programme") : null,
      cancel_note: status === "cancelled" ? "Requested by student" : null,
      notes: i % 7 === 0 ? "Special case: part-time working student" : null,
      created_by: OWNER_ID,
    };

    admissions.push(admission);

    // Create fee items for each semester
    for (let sem = 1; sem <= semesterCount; sem++) {
      const studentFee = 35000 + (sem * 5000) + (i * 1000);
      const aiouFee = 15000 + (sem * 2000);

      const feeItem = {
        id: uuid(),
        admission_id: admission.id,
        kind: "semester",
        semester_number: sem,
        session_code: `${session.split("-")[0]}-${sem % 2 === 0 ? "autumn" : "spring"}`,
        description: `Semester ${sem}`,
        student_fee: studentFee,
      };

      feeItems.push(feeItem);

      // Also create semester_costs
      await supabase.from("semester_costs").insert({
        fee_item_id: feeItem.id,
        aiou_fee: aiouFee,
        aiou_fee_confirmed: status === "confirmed",
        aiou_challan_no: `CHALLAN-${100000 + i * 100 + sem}`,
        aiou_proof_path: i % 3 === 0 ? `proofs/challan-${i}-${sem}.jpg` : null,
        aiou_paid_on: i % 2 === 0 ? new Date(Date.now() - i * 86400000 * 10).toISOString().split("T")[0] : null,
      });
    }

    // Add extra fees for some students
    if (i % 4 === 0) {
      const extraFee = {
        id: uuid(),
        admission_id: admission.id,
        kind: "extra",
        semester_number: null,
        session_code: session,
        description: "Late fee",
        student_fee: 2000,
      };
      feeItems.push(extraFee);
    }
  }

  const { error: admissionsError } = await supabase.from("admissions").insert(admissions);
  if (admissionsError) {
    console.error("Failed to insert admissions:", admissionsError);
    process.exit(1);
  }

  const { error: feeItemsError } = await supabase.from("fee_items").insert(feeItems);
  if (feeItemsError) {
    console.error("Failed to insert fee items:", feeItemsError);
    process.exit(1);
  }
  console.log(`Created ${admissions.length} admissions with ${feeItems.length} fee items`);

  // ============================================================================
  // 5. Payments
  // ============================================================================
  console.log("Creating payments...");
  const payments: any[] = [];
  const allocations: any[] = [];
  let receiptSeq = 1;

  for (let i = 0; i < admissions.length; i++) {
    const admission = admissions[i];
    const admissionFeeItems = feeItems.filter(f => f.admission_id === admission.id);

    // Create 1-3 payments per admission
    const paymentCount = 1 + (i % 3);

    for (let p = 0; p < paymentCount; p++) {
      const amount = 15000 + (p * 10000) + (i * 500);
      const isVoided = i % 10 === 0 && p === 0;

      const payment = {
        id: uuid(),
        receipt_seq: receiptSeq++,
        admission_id: admission.id,
        amount,
        paid_on: new Date(Date.now() - (i * 86400000 * 30) - (p * 86400000 * 15)).toISOString().split("T")[0],
        method: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
        note: p === 0 ? "First payment" : null,
        proof_path: i % 2 === 0 ? `proofs/payment-${i}-${p}.jpg` : null,
        paid_direct_to_aiou: i % 8 === 0,
        status: isVoided ? "voided" : "posted",
        void_reason: isVoided ? "Wrong amount entered" : null,
        voided_by: isVoided ? OWNER_ID : null,
        voided_at: isVoided ? new Date().toISOString() : null,
        created_by: OWNER_ID,
      };

      payments.push(payment);

      // Allocate to fee items (if not voided)
      if (!isVoided && admissionFeeItems.length > 0) {
        const feeItem = admissionFeeItems[p % admissionFeeItems.length];
        allocations.push({
          payment_id: payment.id,
          fee_item_id: feeItem.id,
          amount: Math.min(amount, feeItem.student_fee),
        });
      }
    }
  }

  const { error: paymentsError } = await supabase.from("payments").insert(payments);
  if (paymentsError) {
    console.error("Failed to insert payments:", paymentsError);
    process.exit(1);
  }

  const { error: allocationsError } = await supabase.from("payment_allocations").insert(allocations);
  if (allocationsError) {
    console.error("Failed to insert allocations:", allocationsError);
    process.exit(1);
  }
  console.log(`Created ${payments.length} payments with ${allocations.length} allocations`);

  // ============================================================================
  // 6. Objections
  // ============================================================================
  console.log("Creating objections...");
  const objections: any[] = [];

  for (let i = 0; i < 5; i++) {
    const admission = admissions.filter(a => a.status === "objection")[i] || admissions[i];

    const objection = {
      id: uuid(),
      admission_id: admission.id,
      objected_on: new Date(Date.now() - i * 86400000 * 5).toISOString().split("T")[0],
      note: i % 2 === 0 ? "Short fee: documents missing" : "Certificate not verified",
      previous_status: "in_process",
      resolved_at: i % 2 === 0 ? new Date().toISOString() : null,
      resolved_by: i % 2 === 0 ? OWNER_ID : null,
      created_by: OWNER_ID,
    };

    objections.push(objection);
  }

  const { error: objectionsError } = await supabase.from("objections").insert(objections);
  if (objectionsError) {
    console.error("Failed to insert objections:", objectionsError);
    process.exit(1);
  }
  console.log(`Created ${objections.length} objections`);

  // ============================================================================
  // 7. Refunds (for cancelled admissions)
  // ============================================================================
  console.log("Creating refunds...");
  const refunds: any[] = [];

  const cancelledAdmissions = admissions.filter(a => a.status === "cancelled");
  for (let i = 0; i < Math.min(cancelledAdmissions.length, 3); i++) {
    const admission = cancelledAdmissions[i];

    const refund = {
      id: uuid(),
      admission_id: admission.id,
      amount: 10000 + (i * 5000),
      returned_on: new Date(Date.now() - i * 86400000 * 10).toISOString().split("T")[0],
      method: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
      note: "Student left early, partial refund",
      status: "posted",
      created_by: OWNER_ID,
    };

    refunds.push(refund);
  }

  const { error: refundsError } = await supabase.from("refunds").insert(refunds);
  if (refundsError) {
    console.error("Failed to insert refunds:", refundsError);
    process.exit(1);
  }
  console.log(`Created ${refunds.length} refunds`);

  // ============================================================================
  // 8. Ledger Entries
  // ============================================================================
  console.log("Creating ledger entries...");
  const ledgerEntries: any[] = [];

  const { data: categoriesData } = await supabase.from("ledger_categories").select("*");

  if (categoriesData) {
    for (let i = 0; i < 15; i++) {
      const category = categoriesData[i % categoriesData.length];
      const isIncome = category.kind === "income";

      const entry = {
        id: uuid(),
        kind: category.kind,
        category_id: category.id,
        amount: 5000 + (i * 2000),
        entry_date: new Date(Date.now() - i * 86400000 * 7).toISOString().split("T")[0],
        note: isIncome ? "Payment received" : "Office expense",
        status: i % 10 === 0 ? "voided" : "posted",
        void_reason: i % 10 === 0 ? "Duplicate entry" : null,
        voided_by: i % 10 === 0 ? OWNER_ID : null,
        voided_at: i % 10 === 0 ? new Date().toISOString() : null,
        created_by: OWNER_ID,
      };

      ledgerEntries.push(entry);
    }
  }

  await supabase.from("ledger_entries").insert(ledgerEntries);
  console.log(`Created ${ledgerEntries.length} ledger entries`);

  // ============================================================================
  // 9. Update Settings
  // ============================================================================
  console.log("Updating settings...");
  await supabase
    .from("settings")
    .update({
      business_name: "AIOU Education Center",
      teacher_name: "Ahmed Khan",
      teacher_phone: "+923001234567",
      assistant_can_see_commission: false,
      no_news_days: 21,
    })
    .eq("id", true);

  // ============================================================================
  // 10. Update receipt counter
  // ============================================================================
  console.log("Updating receipt counter...");
  await supabase
    .from("receipt_counter")
    .update({ last_number: receiptSeq - 1 })
    .eq("id", true);

  console.log("\n✅ Seed completed successfully!");
  console.log(`Summary:`);
  console.log(`  - ${students.length} students`);
  console.log(`  - ${admissions.length} admissions`);
  console.log(`  - ${feeItems.length} fee items`);
  console.log(`  - ${payments.length} payments`);
  console.log(`  - ${objections.length} objections`);
  console.log(`  - ${refunds.length} refunds`);
  console.log(`  - ${ledgerEntries.length} ledger entries`);
  console.log(`  - ${categories.length} ledger categories`);
  console.log("\nYou can now log in and view the dashboard with demo data.");
}

main().catch(console.error);
