"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { databaseError, fail, ok, SESSION_EXPIRED, validationFailed, type ActionResult } from "@/lib/action-result";
import { getAuthedClient } from "@/lib/auth";
import { isUuid } from "@/lib/ids";
import { customerSchema, type CustomerFormValues } from "@/lib/validations/customer";

export interface DuplicateCustomer {
  id: string;
  full_name: string;
  phone: string;
  customer_number: number;
}

export type CustomerActionResult =
  | ActionResult<{ id: string }>
  | { ok: false; error: string; duplicate: DuplicateCustomer; fieldErrors?: Record<string, string> };

async function findByPhone(
  supabase: NonNullable<Awaited<ReturnType<typeof getAuthedClient>>>["supabase"],
  phone: string,
  excludeId?: string,
): Promise<DuplicateCustomer | null> {
  let query = supabase.from("customers").select("id, full_name, phone, customer_number").eq("phone", phone);
  if (excludeId) query = query.neq("id", excludeId);
  const { data } = await query.maybeSingle();
  return data;
}

function duplicateResult(existing: DuplicateCustomer): CustomerActionResult {
  return {
    ok: false,
    error: `${existing.full_name} is already registered with this mobile number.`,
    duplicate: existing,
    fieldErrors: { phone: "This mobile number is already registered" },
  };
}

export async function createCustomer(values: CustomerFormValues): Promise<CustomerActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const existing = await findByPhone(auth.supabase, v.phone);
  if (existing) return duplicateResult(existing);

  const { data, error } = await auth.supabase
    .from("customers")
    .insert({
      full_name: v.fullName,
      phone: v.phone,
      alternate_phone: v.alternatePhone,
      address: v.address,
      city: v.city,
      notes: v.notes,
    })
    .select("id")
    .single();

  if (error) {
    // Lost a race with another tab creating the same customer.
    if (error.code === "23505") {
      const dupe = await findByPhone(auth.supabase, v.phone);
      if (dupe) return duplicateResult(dupe);
    }
    return databaseError(error, "Could not save the customer. Please try again.");
  }

  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return ok({ id: data.id }, "Customer added");
}

export async function updateCustomer(id: string, values: CustomerFormValues): Promise<CustomerActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;
  if (!isUuid(id)) return fail("Customer not found.");

  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const existing = await findByPhone(auth.supabase, v.phone, id);
  if (existing) return duplicateResult(existing);

  const { data, error } = await auth.supabase
    .from("customers")
    .update({
      full_name: v.fullName,
      phone: v.phone,
      alternate_phone: v.alternatePhone,
      address: v.address,
      city: v.city,
      notes: v.notes,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "Could not update the customer. Please try again.");
  if (!data) return fail("Customer not found.");

  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  revalidatePath("/dashboard");
  return ok({ id }, "Customer updated");
}

export async function deleteCustomer(id: string): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;
  if (!isUuid(id)) return fail("Customer not found.");

  const { data, error } = await auth.supabase.from("customers").delete().eq("id", id).select("id");
  if (error) return databaseError(error, "Could not delete the customer.");
  if (!data?.length) return fail("Customer not found.");

  revalidatePath("/customers");
  revalidatePath("/measurements");
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  redirect("/customers?deleted=1");
}
