"use server";

import { revalidatePath } from "next/cache";

import { databaseError, fail, ok, SESSION_EXPIRED, validationFailed, type ActionResult } from "@/lib/action-result";
import { getAuthedClient } from "@/lib/auth";
import { GARMENTS, isGarmentType, slugifyFieldKey, type GarmentType, type MeasurementEntry } from "@/lib/garments";
import { isUuid } from "@/lib/ids";
import {
  measurementSchema,
  measurementUpdateSchema,
  type MeasurementFormValues,
} from "@/lib/validations/measurement";

type EntryInput = { key: string; label: string; value: string };

/**
 * Build the stored entries on the server. For standard garments the labels
 * and order come from the garment catalogue (client labels are not trusted);
 * custom garments keep the tailor's own names in the order they entered them.
 */
function buildEntries(garmentType: GarmentType, entries: EntryInput[]): MeasurementEntry[] {
  const filled = entries.filter((e) => e.value !== "");

  if (garmentType !== "custom") {
    const byKey = new Map(filled.map((e) => [e.key, Number(e.value)]));
    return GARMENTS[garmentType].fields
      .filter((f) => byKey.has(f.key))
      .map((f) => ({ key: f.key, label: f.label, value: byKey.get(f.key)! }));
  }

  const used = new Set<string>();
  return filled.map((e) => {
    const base = slugifyFieldKey(e.label);
    let key = base;
    for (let i = 2; used.has(key); i++) key = `${base}_${i}`;
    used.add(key);
    return { key, label: e.label, value: Number(e.value) };
  });
}

function revalidateMeasurementViews(customerId: string, recordId?: string) {
  revalidatePath("/measurements");
  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  if (recordId) revalidatePath(`/measurements/${recordId}`);
}

/** Always creates a new version; earlier versions are never touched. */
export async function createMeasurement(values: MeasurementFormValues): Promise<ActionResult<{ id: string; version: number }>> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = measurementSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const entries = buildEntries(v.garmentType, v.entries);
  if (entries.length === 0) return fail("Enter at least one measurement.", { entries: "Enter at least one measurement" });

  const { data, error } = await auth.supabase
    .from("measurement_records")
    .insert({
      customer_id: v.customerId,
      garment_type: v.garmentType,
      custom_garment_name: v.garmentType === "custom" ? v.customGarmentName : null,
      measurement_unit: v.unit,
      measurements: entries,
      notes: v.notes,
    })
    .select("id, version_number")
    .single();

  if (error) {
    if (error.code === "23503") return fail("Customer not found. Refresh the page and try again.");
    return databaseError(error, "Could not save the measurements. Please try again.");
  }

  revalidateMeasurementViews(v.customerId, data.id);
  return ok({ id: data.id, version: data.version_number }, `Saved as version ${data.version_number}`);
}

/**
 * Corrects an existing record in place. The database trigger writes the
 * previous values to measurement_audit_logs, so nothing is lost.
 */
export async function updateMeasurement(values: {
  id: string;
  unit: "in" | "cm";
  entries: EntryInput[];
  notes: string;
}): Promise<ActionResult<{ id: string }>> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = measurementUpdateSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const { data: record, error: loadError } = await auth.supabase
    .from("measurement_records")
    .select("id, customer_id, garment_type")
    .eq("id", v.id)
    .maybeSingle();
  if (loadError) return databaseError(loadError, "Could not load the measurement record.");
  if (!record || !isGarmentType(record.garment_type)) return fail("Measurement record not found.");

  if (record.garment_type === "custom") {
    const missing = v.entries.findIndex((e) => e.value !== "" && e.label === "");
    if (missing >= 0) return fail("Name every measurement you entered.", { [`entries.${missing}.label`]: "Name this measurement" });
  }

  const entries = buildEntries(record.garment_type, v.entries);
  if (entries.length === 0) return fail("Enter at least one measurement.", { entries: "Enter at least one measurement" });

  const { error } = await auth.supabase
    .from("measurement_records")
    .update({ measurement_unit: v.unit, measurements: entries, notes: v.notes })
    .eq("id", v.id);
  if (error) return databaseError(error, "Could not update the measurements. Please try again.");

  revalidateMeasurementViews(record.customer_id, record.id);
  return ok({ id: record.id }, "Measurements updated — previous values kept in the change log");
}

/** Light-weight read used by the order form when a customer is picked. */
export async function listCustomerMeasurementOptions(customerId: string) {
  const auth = await getAuthedClient();
  if (!auth || !isUuid(customerId)) return [];
  const { data } = await auth.supabase
    .from("measurement_overview")
    .select("id, garment_type, custom_garment_name, version_number, created_at, is_latest")
    .eq("customer_id", customerId)
    .order("garment_key")
    .order("version_number", { ascending: false });
  return data ?? [];
}
