import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/**
 * The signed-in user, verified with the Supabase Auth server (not just read
 * from the cookie). Memoised for the duration of a single request.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

/** For pages and layouts: the user, or a redirect to /login. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * For Server Actions and Route Handlers: an authenticated Supabase client,
 * or null when the session has expired. Every query made with it is scoped
 * to the user by Row Level Security.
 */
export async function getAuthedClient() {
  const user = await getCurrentUser();
  if (!user) return null;
  return { user, supabase: await createClient() };
}
