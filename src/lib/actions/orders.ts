"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { databaseError, fail, ok, SESSION_EXPIRED, validationFailed, type ActionResult } from "@/lib/action-result";
import { getAuthedClient } from "@/lib/auth";
import { isUuid } from "@/lib/ids";
import {
  orderCreateSchema,
  orderStatusSchema,
  orderUpdateSchema,
  paymentSchema,
  type OrderCreateFormValues,
  type OrderStatus,
  type OrderUpdateFormValues,
  type PaymentFormValues,
} from "@/lib/validations/order";

function revalidateOrderViews(orderId?: string, customerId?: string) {
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/customers");
  if (orderId) revalidatePath(`/orders/${orderId}`);
  if (customerId) revalidatePath(`/customers/${customerId}`);
}

function measurementIdOrNull(value: string): string | null | "invalid" {
  if (value === "") return null;
  return isUuid(value) ? value : "invalid";
}

/**
 * Creates the order and (optionally) records the advance in one database
 * transaction. Measurements are only referenced, never modified.
 */
export async function createOrder(values: OrderCreateFormValues): Promise<ActionResult<{ id: string }>> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = orderCreateSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const measurementId = measurementIdOrNull(v.measurementRecordId);
  if (measurementId === "invalid") return fail("Choose a valid measurement record.");

  const { data, error } = await auth.supabase.rpc("create_order", {
    p_customer_id: v.customerId,
    p_garment_type: v.garmentType,
    p_custom_garment_name: v.garmentType === "custom" ? v.customGarmentName : undefined,
    p_measurement_record_id: measurementId ?? undefined,
    p_quantity: v.quantity,
    p_fabric_description: v.fabricDescription ?? undefined,
    p_special_instructions: v.specialInstructions ?? undefined,
    p_order_date: v.orderDate,
    p_delivery_date: v.deliveryDate,
    p_total_amount: v.totalAmount,
    p_order_status: v.orderStatus,
    p_advance_amount: v.advanceAmount,
    p_advance_method: v.advanceMethod,
  });

  if (error || !data) return databaseError(error, "Could not create the order. Please try again.");

  revalidateOrderViews(data, v.customerId);
  return ok({ id: data }, "Order created");
}

export async function updateOrder(values: OrderUpdateFormValues): Promise<ActionResult<{ id: string }>> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = orderUpdateSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const measurementId = measurementIdOrNull(v.measurementRecordId);
  if (measurementId === "invalid") return fail("Choose a valid measurement record.");

  const { data, error } = await auth.supabase
    .from("orders")
    .update({
      garment_type: v.garmentType,
      custom_garment_name: v.garmentType === "custom" ? v.customGarmentName : null,
      measurement_record_id: measurementId,
      quantity: v.quantity,
      fabric_description: v.fabricDescription,
      special_instructions: v.specialInstructions,
      order_date: v.orderDate,
      delivery_date: v.deliveryDate,
      total_amount: v.totalAmount,
      order_status: v.orderStatus,
    })
    .eq("id", v.id)
    .eq("customer_id", v.customerId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") return fail("The selected measurement record does not belong to this customer.");
    return databaseError(error, "Could not update the order. Please try again.");
  }
  if (!data) return fail("Order not found.");

  revalidateOrderViews(v.id, v.customerId);
  return ok({ id: v.id }, "Order updated");
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = orderStatusSchema.safeParse({ id, status });
  if (!parsed.success) return fail("Invalid status.");

  const { data, error } = await auth.supabase
    .from("orders")
    .update({ order_status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id, customer_id")
    .maybeSingle();
  if (error) return databaseError(error, "Could not update the status.");
  if (!data) return fail("Order not found.");

  revalidateOrderViews(data.id, data.customer_id);
  return ok(undefined, "Status updated");
}

export async function deleteOrder(id: string): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;
  if (!isUuid(id)) return fail("Order not found.");

  const { data, error } = await auth.supabase.from("orders").delete().eq("id", id).select("id, customer_id");
  if (error) return databaseError(error, "Could not delete the order.");
  if (!data?.length) return fail("Order not found.");

  revalidateOrderViews(undefined, data[0].customer_id);
  redirect("/orders?deleted=1");
}

export async function addPayment(values: PaymentFormValues): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const { error } = await auth.supabase.from("order_payments").insert({
    order_id: v.orderId,
    amount: v.amount,
    payment_date: v.paymentDate,
    payment_method: v.paymentMethod,
    notes: v.notes,
  });
  if (error) return databaseError(error, "Could not record the payment.");

  revalidateOrderViews(v.orderId);
  return ok(undefined, "Payment recorded");
}

export async function deletePayment(paymentId: string, orderId: string): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;
  if (!isUuid(paymentId) || !isUuid(orderId)) return fail("Payment not found.");

  const { data, error } = await auth.supabase
    .from("order_payments")
    .delete()
    .eq("id", paymentId)
    .eq("order_id", orderId)
    .select("id");
  if (error) return databaseError(error, "Could not remove the payment.");
  if (!data?.length) return fail("Payment not found.");

  revalidateOrderViews(orderId);
  return ok(undefined, "Payment removed");
}
