/**
 * Provision the initial TailorDesk owner account in Supabase Auth.
 *
 *   npm run provision:admin                 # create the owner if missing
 *   npm run provision:admin -- --reset-password   # also reset an existing owner's password
 *
 * Reads from .env.local (or the process environment):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME (optional), ADMIN_SHOP_NAME (optional)
 *
 * Safe to run repeatedly: an existing user with the same email is never duplicated.
 * The service role key is used only here, in a trusted local process — never in the app.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`✖ Missing ${name}. Add it to .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

async function findUserByEmail(
  admin: ReturnType<typeof createClient>["auth"]["admin"],
  email: string,
) {
  const perPage = 200;
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.listUsers({ page, perPage });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < perPage) return null;
  }
  return null;
}

async function main() {
  const url = required("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = required("SUPABASE_SERVICE_ROLE_KEY");
  const email = required("ADMIN_EMAIL").toLowerCase();
  const password = required("ADMIN_PASSWORD");
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || undefined;
  const shopName = process.env.ADMIN_SHOP_NAME?.trim() || undefined;
  const resetPassword = process.argv.includes("--reset-password");

  if (password.length < 8) {
    console.error("✖ ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const existing = await findUserByEmail(supabase.auth.admin, email);

  if (existing) {
    if (resetPassword) {
      const { error } = await supabase.auth.admin.updateUserById(existing.id, { password });
      if (error) throw error;
      console.log(`✔ Owner ${email} already exists — password reset.`);
    } else {
      console.log(`✔ Owner ${email} already exists — nothing to do. (Use --reset-password to change it.)`);
    }
    return;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, shop_name: shopName },
  });
  if (error) throw error;

  console.log(`✔ Created owner ${email} (${data.user.id}).`);
  console.log("  A profile and default shop settings were created by the database trigger.");
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`✖ Provisioning failed: ${message}`);
  process.exit(1);
});
