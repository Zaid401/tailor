import { z } from "zod";

import { optionalText } from "./common";

export const settingsSchema = z.object({
  shopName: z
    .string()
    .trim()
    .min(1, { error: "Shop name is required" })
    .max(120, { error: "Shop name must be 120 characters or fewer" }),
  ownerName: optionalText(120, "Owner name"),
  phone: z
    .string()
    .trim()
    .max(20, { error: "Phone must be 20 characters or fewer" })
    .refine((v) => v === "" || /^[+\d\s()-]{6,20}$/.test(v), { error: "Enter a valid phone number" })
    .transform((v) => (v === "" ? null : v)),
  address: optionalText(500, "Address"),
  defaultUnit: z.enum(["in", "cm"]),
});

export type SettingsFormValues = z.input<typeof settingsSchema>;

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address" }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Enter your password" }),
});

export type LoginFormValues = z.input<typeof loginSchema>;
