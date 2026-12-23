#!/usr/bin/env node
/**
 * LAUE — Secure Manual Initial SUPER_ADMIN Bootstrap Script
 *
 * Usage:
 *   npm run setup:admin -- admin@yourdomain.org
 *   or configure INITIAL_SUPER_ADMIN_EMAIL in .env.local and run `npm run setup:admin`
 *
 * This script runs strictly from the server CLI using SUPABASE_SERVICE_ROLE_KEY.
 * Public visitors can never self-register as administrators.
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local."
    );
    process.exit(1);
  }

  let email = (process.argv[2] || process.env.INITIAL_SUPER_ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();

  if (!email || !email.includes("@")) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    email = (await rl.question("Enter initial SUPER_ADMIN email: "))
      .trim()
      .toLowerCase();
    rl.close();
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Invalid email address provided.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Check if an auth user already exists for this email
  const { data: usersPage, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (listErr) {
    console.error("Failed to inspect Supabase Auth users:", listErr.message);
    process.exit(1);
  }

  let authUser = usersPage.users.find(
    (u) => (u.email || "").toLowerCase() === email
  );

  if (!authUser) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const password = await rl.question(
      `No Supabase Auth user found for ${email}. Enter an initial password (min 12 chars) to create one: `
    );
    rl.close();

    if (password.trim().length < 12) {
      console.error("Password must be at least 12 characters.");
      process.exit(1);
    }

    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email,
        password: password.trim(),
        email_confirm: true,
      });

    if (createErr || !created.user) {
      console.error("Failed to create Supabase Auth user:", createErr?.message);
      process.exit(1);
    }
    authUser = created.user;
    console.log(`Created confirmed Supabase Auth user: ${authUser.id}`);
  }

  const { data: adminRecord, error: upsertErr } = await supabase
    .from("admin_users")
    .upsert(
      {
        email,
        auth_user_id: authUser.id,
        role: "SUPER_ADMIN",
        is_active: true,
      },
      { onConflict: "email" }
    )
    .select("id, email, role, is_active")
    .single();

  if (upsertErr) {
    console.error("Failed to upsert admin_users record:", upsertErr.message);
    process.exit(1);
  }

  console.log("Initial SUPER_ADMIN configured successfully:", adminRecord);
}

main().catch((err) => {
  console.error("Bootstrap error:", err);
  process.exit(1);
});
