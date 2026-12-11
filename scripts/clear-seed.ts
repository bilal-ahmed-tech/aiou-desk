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

async function clear() {
  console.log("Clearing seeded data...");
  await supabase.from("ledger_entries").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("ledger_categories").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("refunds").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("objections").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("payment_allocations").delete().neq("payment_id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("payments").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("semester_costs").delete().neq("fee_item_id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("fee_items").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("admissions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("students").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  console.log("✅ Cleared");
}

clear().catch(console.error);
