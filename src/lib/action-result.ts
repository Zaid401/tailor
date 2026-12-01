import type { z } from "zod";

export type FieldErrors = Record<string, string>;

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: string, fieldErrors?: FieldErrors): { ok: false; error: string; fieldErrors?: FieldErrors } {
  return { ok: false, error, fieldErrors };
}

export const SESSION_EXPIRED = fail("Your session has expired. Please sign in again.");

/** Flatten Zod issues into { "path.to.field": "message" } for react-hook-form. */
export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "root";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function validationFailed(error: z.ZodError) {
  return fail("Please correct the highlighted fields.", zodFieldErrors(error));
}

/** Postgres errors → messages a shop owner can act on. */
export function databaseError(err: { code?: string; message?: string } | null | undefined, fallback: string) {
  if (!err) return fail(fallback);
  switch (err.code) {
    case "23514": // check_violation — our triggers raise readable messages
    case "P0001":
      return fail(err.message ?? fallback);
    case "23503":
      return fail("A linked record no longer exists. Refresh the page and try again.");
    case "23505":
      return fail("This record already exists.");
    case "42501":
      return fail("You do not have permission to do that.");
    default:
      return fail(fallback);
  }
}
