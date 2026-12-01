import { z } from "zod";

import { optionalMobile, optionalText, requiredMobile } from "./common";

export const customerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: "Enter the customer's full name" })
      .max(120, { error: "Name must be 120 characters or fewer" }),
    phone: requiredMobile,
    alternatePhone: optionalMobile,
    address: optionalText(500, "Address"),
    city: optionalText(80, "City"),
    notes: optionalText(2000, "Notes"),
  })
  .refine((v) => !v.alternatePhone || v.alternatePhone !== v.phone, {
    path: ["alternatePhone"],
    error: "Alternate number is the same as the mobile number",
  });

export type CustomerFormValues = z.input<typeof customerSchema>;
export type CustomerInput = z.output<typeof customerSchema>;

export const emptyCustomerForm: CustomerFormValues = {
  fullName: "",
  phone: "",
  alternatePhone: "",
  address: "",
  city: "",
  notes: "",
};
