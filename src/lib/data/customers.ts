import "server-only";

import { escapeLike } from "@/lib/ids";
import { phoneSearchDigits } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { paginate, range, type CustomerOverview, type Paginated } from "./types";

export type CustomerSort = "newest" | "oldest" | "name" | "recent_visit";

export interface CustomerListParams {
  q?: string;
  from?: string;
  to?: string;
  sort?: CustomerSort;
  page?: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function listCustomers(params: CustomerListParams): Promise<Paginated<CustomerOverview>> {
  const supabase = await createClient();
  const page = params.page ?? 1;
  const [start, end] = range(page);

  let query = supabase.from("customer_overview").select("*", { count: "exact" });

  const q = params.q?.trim();
  if (q) {
    const digits = phoneSearchDigits(q);
    const code = /^c-?(\d{1,6})$/i.exec(q);
    if (code) {
      query = query.eq("customer_number", Number(code[1]));
    } else if (digits) {
      query = query.or(`phone.ilike.%${digits}%,alternate_phone.ilike.%${digits}%`);
    } else {
      query = query.ilike("full_name", `%${escapeLike(q)}%`);
    }
  }
  if (params.from && DATE_RE.test(params.from)) query = query.gte("created_at", `${params.from}T00:00:00+05:30`);
  if (params.to && DATE_RE.test(params.to)) query = query.lte("created_at", `${params.to}T23:59:59.999+05:30`);

  switch (params.sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "name":
      query = query.order("full_name", { ascending: true });
      break;
    case "recent_visit":
      query = query.order("last_visit_at", { ascending: false, nullsFirst: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, count, error } = await query.range(start, end);
  if (error) throw new Error(`Could not load customers: ${error.message}`);
  return paginate(data, count, page);
}

export async function getCustomer(id: string): Promise<CustomerOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("customer_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load customer: ${error.message}`);
  return data;
}

export async function recentCustomers(limit = 6): Promise<CustomerOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_overview")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load recent customers: ${error.message}`);
  return data ?? [];
}
