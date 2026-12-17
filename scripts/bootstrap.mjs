#!/usr/bin/env node
// Creates the workspace and its first owner on a fresh (hosted) Supabase project.
// Usage:
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SECRET_KEY=sb_secret_... \
//   node scripts/bootstrap.mjs --workspace "Recruiting team" --email you@company.com --name "Your Name"
// You'll be asked for a password (not echoed). Safe to re-run: it refuses if a workspace exists.
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";
import readline from "node:readline";

const { values } = parseArgs({
  options: {
    workspace: { type: "string" },
    email: { type: "string" },
    name: { type: "string", default: "" },
  },
});

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret || !values.workspace || !values.email) {
  console.error("Missing SUPABASE_URL, SUPABASE_SECRET_KEY, --workspace or --email. See the header of this file.");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? s : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = process.env.BOOTSTRAP_PASSWORD ?? (await askHidden("Owner password (min 8, letters + digits): "));
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error("Password must be at least 8 characters with a letter and a number.");
  process.exit(1);
}

const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const { count } = await admin.from("workspaces").select("id", { count: "exact", head: true });
if ((count ?? 0) > 0) {
  console.error("A workspace already exists. Invite people from Settings → Team instead.");
  process.exit(1);
}

const { data: created, error: userError } = await admin.auth.admin.createUser({
  email: values.email.trim().toLowerCase(),
  password,
  email_confirm: true,
  user_metadata: { full_name: values.name },
});
if (userError) {
  console.error(`Could not create the user: ${userError.message}`);
  process.exit(1);
}

const { data: workspace, error: wsError } = await admin
  .from("workspaces")
  .insert({ name: values.workspace })
  .select("id")
  .single();
if (wsError) {
  console.error(`Could not create the workspace: ${wsError.message}`);
  await admin.auth.admin.deleteUser(created.user.id);
  process.exit(1);
}

const { error: memberError } = await admin
  .from("memberships")
  .insert({ workspace_id: workspace.id, user_id: created.user.id, role: "owner" });
if (memberError) {
  console.error(`Could not add the owner: ${memberError.message}`);
  process.exit(1);
}

console.log(`Done. Sign in as ${values.email} — statuses and the three companies were created for "${values.workspace}".`);
