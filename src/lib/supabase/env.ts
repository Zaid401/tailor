/**
 * Public Supabase configuration. These two values are safe to ship to the
 * browser — access is governed by Row Level Security, not by secrecy.
 *
 * The service role key is deliberately NOT read here; it is only used by the
 * provisioning script in /scripts and must never be imported by app code.
 */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (see .env.example).",
    );
  }

  return { url, anonKey };
}
