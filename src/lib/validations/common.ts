import { z } from "zod";

import { normalizeIndianMobile } from "@/lib/phone";

/** Optional free text: trimmed, empty string becomes null. */
export const optionalText = (max: number, label = "This field") =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} must be ${max} characters or fewer` })
    .transform((v) => (v === "" ? null : v));

export const requiredMobile = z
  .string()
  .trim()
  .min(1, { error: "Mobile number is required" })
  .transform((v, ctx) => {
    const normalized = normalizeIndianMobile(v);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
      return z.NEVER;
    }
    return normalized;
  });

export const optionalMobile = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const normalized = normalizeIndianMobile(v);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
      return z.NEVER;
    }
    return normalized;
  });

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Enter a valid date" })
  .refine((v) => !Number.isNaN(Date.parse(v)), { error: "Enter a valid date" });

/** Rupee amount typed into a text input: "1500", "1500.50". */
export const moneyInput = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `${label} is required` })
    .regex(/^\d{1,10}(\.\d{1,2})?$/, { error: `${label} must be a number with up to 2 decimals` })
    .transform(Number);

export const optionalMoneyInput = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^(\d{1,10}(\.\d{1,2})?)?$/, { error: `${label} must be a number with up to 2 decimals` })
    .transform((v) => (v === "" ? 0 : Number(v)));

export const uuid = z.uuid({ error: "Invalid reference" });
