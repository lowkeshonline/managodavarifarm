#!/usr/bin/env node
/**
 * Creates (or updates) a Supabase Auth admin and grants access in admin_users.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     npm run create-admin -- owner@example.com 'a-strong-password'
 *
 * Or set the variables in .env.local first (the script reads it).
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  try {
    const contents = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of contents.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const index = trimmed.indexOf("=");
      if (index === -1) continue;
      const key = trimmed.slice(0, index).trim();
      const value = trimmed.slice(index + 1).trim();
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // .env.local is optional; env vars may be supplied by the shell.
  }
}

loadEnvLocal();

const [emailArg, passwordArg] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!emailArg || !passwordArg) {
  console.error("Usage: npm run create-admin -- <email> <password>");
  process.exit(1);
}
if (passwordArg.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}
if (!url || !secretKey) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (shell or .env.local) first.",
  );
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const email = emailArg.trim().toLowerCase();

async function findExistingUser() {
  let page = 1;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 1000) return null;
    page += 1;
  }
}

async function main() {
  let user = await findExistingUser();
  if (user) {
    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      password: passwordArg,
      email_confirm: true,
    });
    if (error) throw error;
    console.log(`Updated password for existing auth user ${email}.`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: passwordArg,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
    console.log(`Created auth user ${email}.`);
  }

  const { error: adminError } = await supabase
    .from("admin_users")
    .upsert({ user_id: user.id, email }, { onConflict: "user_id" });
  if (adminError) throw adminError;
  console.log(`Granted admin access to ${email}. Sign in at /admin/login.`);
}

main().catch((error) => {
  console.error("Failed to create admin:", error.message ?? error);
  process.exit(1);
});
