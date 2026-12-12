import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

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
} catch (e) {}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function check() {
  console.log("=== Database Check ===\n");

  const [students, profiles, admissions] = await Promise.all([
    supabase.from("students").select("id, full_name", { count: "exact" }),
    supabase.from("profiles").select("id, full_name, role, is_active"),
    supabase.from("admissions").select("id, programme_name", { count: "exact" }),
  ]);

  if (students.error) console.log("students error:", students.error);
  if (profiles.error) console.log("profiles error:", profiles.error);
  if (admissions.error) console.log("admissions error:", admissions.error);

  console.log(`Students: ${students.count} rows`);
  if (students.data && students.data.length > 0) {
    console.log("  Sample:", students.data[0]);
  }

  console.log(`\nAdmissions: ${admissions.count} rows`);

  console.log(`\nProfiles: ${profiles.data?.length || 0} rows`);
  profiles.data?.forEach((p) => {
    console.log(`  - ${p.full_name} (${p.role}, active: ${p.is_active})`);
  });

  console.log("\n=== Issue Diagnosis ===");
  if (students.count === 0) {
    console.log("❌ No students in database - seed may have failed");
  } else if (profiles.data?.length === 0) {
    console.log("❌ No profiles - you need to log in to create your profile");
  } else {
    const activeStaff = (profiles.data ?? []).filter((p) => p.is_active && (p.role === "owner" || p.role === "assistant"));
    if (activeStaff.length === 0) {
      console.log("❌ No active staff profiles - your profile may not have a role set");
    } else {
      console.log("✅ Database has data and active staff profiles");
      console.log("   Try logging out and logging back in to refresh your session");
    }
  }
}

check().catch(console.error);
