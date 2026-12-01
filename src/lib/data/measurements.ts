import "server-only";

import { escapeLike } from "@/lib/ids";
import { phoneSearchDigits } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { paginate, range, type MeasurementAuditLog, type MeasurementOverview, type Paginated } from "./types";

export async function getMeasurement(id: string): Promise<MeasurementOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("measurement_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load measurement: ${error.message}`);
  return data;
}

/** All of a customer's records, newest version first within each garment. */
export async function measurementsForCustomer(customerId: string): Promise<MeasurementOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("measurement_overview")
    .select("*")
    .eq("customer_id", customerId)
    .order("garment_key", { ascending: true })
    .order("version_number", { ascending: false });
  if (error) throw new Error(`Could not load measurements: ${error.message}`);
  return data ?? [];
}

/** Every version of one garment for one customer. */
export async function measurementVersions(customerId: string, garmentKey: string): Promise<MeasurementOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("measurement_overview")
    .select("*")
    .eq("customer_id", customerId)
    .eq("garment_key", garmentKey)
    .order("version_number", { ascending: false });
  if (error) throw new Error(`Could not load measurement history: ${error.message}`);
  return data ?? [];
}

export async function auditLogsFor(recordId: string): Promise<MeasurementAuditLog[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("measurement_audit_logs")
    .select("*")
    .eq("measurement_record_id", recordId)
    .order("changed_at", { ascending: false });
  if (error) throw new Error(`Could not load change history: ${error.message}`);
  return data ?? [];
}

export interface MeasurementListParams {
  q?: string;
  garment?: string;
  scope?: "latest" | "all";
  page?: number;
}

export async function listMeasurements(params: MeasurementListParams): Promise<Paginated<MeasurementOverview>> {
  const supabase = await createClient();
  const page = params.page ?? 1;
  const [start, end] = range(page);

  let query = supabase.from("measurement_overview").select("*", { count: "exact" });

  const q = params.q?.trim();
  if (q) {
    const digits = phoneSearchDigits(q);
    query = digits ? query.ilike("customer_phone", `%${digits}%`) : query.ilike("customer_name", `%${escapeLike(q)}%`);
  }
  if (params.garment) query = query.eq("garment_type", params.garment);
  if (params.scope !== "all") query = query.eq("is_latest", true);

  const { data, count, error } = await query.order("created_at", { ascending: false }).range(start, end);
  if (error) throw new Error(`Could not load measurements: ${error.message}`);
  return paginate(data, count, page);
}

/** The latest record of each garment for a customer (for printing a full set). */
export async function latestMeasurementsForCustomer(customerId: string): Promise<MeasurementOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("measurement_overview")
    .select("*")
    .eq("customer_id", customerId)
    .eq("is_latest", true)
    .order("garment_type", { ascending: true });
  if (error) throw new Error(`Could not load measurements: ${error.message}`);
  return data ?? [];
}
