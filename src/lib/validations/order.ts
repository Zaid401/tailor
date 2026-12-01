import { z } from "zod";

import { GARMENT_TYPES } from "@/lib/garments";
import { isoDate, moneyInput, optionalMoneyInput, optionalText, uuid } from "./common";

export const ORDER_STATUSES = ["pending", "in_progress", "ready", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["cash", "upi", "card", "bank_transfer", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  bank_transfer: "Bank transfer",
  other: "Other",
};

const orderFields = {
  customerId: uuid,
  garmentType: z.enum(GARMENT_TYPES, { error: "Choose a garment type" }),
  customGarmentName: z.string().trim().max(80),
  measurementRecordId: z.string().trim(),
  quantity: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, { error: "Quantity must be a whole number" })
    .transform(Number)
    .refine((n) => n >= 1 && n <= 999, { error: "Quantity must be between 1 and 999" }),
  fabricDescription: optionalText(500, "Fabric description"),
  specialInstructions: optionalText(2000, "Special instructions"),
  orderDate: isoDate,
  deliveryDate: isoDate,
  totalAmount: moneyInput("Total price"),
  orderStatus: z.enum(ORDER_STATUSES),
};

function refineOrder(
  v: { garmentType: string; customGarmentName: string; orderDate: string; deliveryDate: string },
  ctx: z.RefinementCtx,
) {
  if (v.garmentType === "custom" && v.customGarmentName.length === 0) {
    ctx.addIssue({ code: "custom", path: ["customGarmentName"], message: "Name the custom garment" });
  }
  if (v.deliveryDate < v.orderDate) {
    ctx.addIssue({ code: "custom", path: ["deliveryDate"], message: "Delivery date cannot be before the order date" });
  }
}

export const orderCreateSchema = z
  .object({
    ...orderFields,
    advanceAmount: optionalMoneyInput("Advance"),
    advanceMethod: z.enum(PAYMENT_METHODS),
  })
  .superRefine((v, ctx) => {
    refineOrder(v, ctx);
    if (v.advanceAmount > v.totalAmount) {
      ctx.addIssue({ code: "custom", path: ["advanceAmount"], message: "Advance cannot be more than the total price" });
    }
  });

export type OrderCreateFormValues = z.input<typeof orderCreateSchema>;
export type OrderCreateInput = z.output<typeof orderCreateSchema>;

export const orderUpdateSchema = z.object({ ...orderFields, id: uuid }).superRefine(refineOrder);
export type OrderUpdateFormValues = z.input<typeof orderUpdateSchema>;

export const orderStatusSchema = z.object({ id: uuid, status: z.enum(ORDER_STATUSES) });

export const paymentSchema = z.object({
  orderId: uuid,
  amount: moneyInput("Amount").refine((n) => n > 0, { error: "Amount must be more than zero" }),
  paymentDate: isoDate,
  paymentMethod: z.enum(PAYMENT_METHODS),
  notes: optionalText(500, "Notes"),
});

export type PaymentFormValues = z.input<typeof paymentSchema>;
