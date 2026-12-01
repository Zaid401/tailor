import { z } from "zod";

import { GARMENT_TYPES } from "@/lib/garments";
import { optionalText, uuid } from "./common";

const VALUE_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

export const measurementEntryInput = z.object({
  key: z.string().trim().max(64),
  label: z
    .string()
    .trim()
    .max(60, { error: "Field name must be 60 characters or fewer" }),
  value: z
    .string()
    .trim()
    .refine((v) => v === "" || VALUE_PATTERN.test(v), {
      error: "Use a number like 38 or 38.5",
    })
    .refine((v) => v === "" || (Number(v) > 0 && Number(v) < 1000), {
      error: "Must be between 0 and 999",
    }),
});

export const measurementSchema = z
  .object({
    customerId: uuid,
    garmentType: z.enum(GARMENT_TYPES, { error: "Choose a garment type" }),
    customGarmentName: z.string().trim().max(80, { error: "Name must be 80 characters or fewer" }),
    unit: z.enum(["in", "cm"]),
    entries: z.array(measurementEntryInput).max(60, { error: "Too many measurement fields" }),
    notes: optionalText(2000, "Notes"),
  })
  .superRefine((v, ctx) => {
    if (v.garmentType === "custom" && v.customGarmentName.length === 0) {
      ctx.addIssue({ code: "custom", path: ["customGarmentName"], message: "Name the custom garment" });
    }
    const filled = v.entries.filter((e) => e.value !== "");
    if (filled.length === 0) {
      ctx.addIssue({ code: "custom", path: ["entries"], message: "Enter at least one measurement" });
    }
    if (v.garmentType === "custom") {
      const seen = new Set<string>();
      v.entries.forEach((e, i) => {
        if (e.value !== "" && e.label === "") {
          ctx.addIssue({ code: "custom", path: ["entries", i, "label"], message: "Name this measurement" });
        }
        const k = e.label.toLowerCase();
        if (k && seen.has(k)) {
          ctx.addIssue({ code: "custom", path: ["entries", i, "label"], message: "Duplicate field name" });
        }
        if (k) seen.add(k);
      });
    }
  });

export type MeasurementFormValues = z.input<typeof measurementSchema>;
export type MeasurementInput = z.output<typeof measurementSchema>;

/** Editing keeps customer + garment fixed (they define the version history). */
export const measurementUpdateSchema = z.object({
  id: uuid,
  unit: z.enum(["in", "cm"]),
  entries: z.array(measurementEntryInput).max(60),
  notes: optionalText(2000, "Notes"),
});
