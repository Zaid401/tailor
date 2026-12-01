"use server";

import { redirect } from "next/navigation";

import { fail, validationFailed, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, type LoginFormValues } from "@/lib/validations/settings";

/** Only allow redirects back into the app (no open redirects). */
function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) return "/dashboard";
  return next;
}

export async function signIn(values: LoginFormValues, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.status === 429) return fail("Too many sign-in attempts. Please wait a minute and try again.");
    if (error.status === 400 || error.code === "invalid_credentials") {
      return fail("Incorrect email or password.");
    }
    return fail("We couldn't sign you in right now. Please try again.");
  }

  redirect(safeNext(next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
