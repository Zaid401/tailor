import "server-only";

import { addDaysISO, todayISO } from "@/lib/format";
import { escapeLike } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUSES } from "@/lib/validations/order";
import { paginate, range, type OrderOverview, type OrderPayment, type Paginated } from "./types";

export type OrderSort = "newest" | "oldest" | "delivery_asc" | "delivery_desc" | "balance_desc";

export interface OrderListParams {
  q?: string;
  status?: string;
  payment?: string;
  sort?: OrderSort;
  page?: number;
}

const OPEN_STATUSES = ["pending", "in_progress", "ready"];

export async function listOrders(params: OrderListParams): Promise<Paginated<OrderOverview>> {
  const supabase = await createClient();
  const page = params.page ?? 1;
  const [start, end] = range(page);

  let query = supabase.from("order_overview").select("*", { count: "exact" });

  const q = params.q?.trim();
  if (q) {
    const orderNo = /^#?(\d{1,7})$/.exec(q);
    if (orderNo && q.replace(/\D/g, "").length <= 7) {
      query = query.eq("order_number", Number(orderNo[1]));
    } else if (/^[+\d\s-]{3,}$/.test(q)) {
      query = query.ilike("customer_phone", `%${q.replace(/\D/g, "").slice(-10)}%`);
    } else {
      query = query.ilike("customer_name", `%${escapeLike(q)}%`);
    }
  }

  if (params.status === "open") query = query.in("order_status", OPEN_STATUSES);
  else if (params.status === "overdue") query = query.in("order_status", OPEN_STATUSES).lt("delivery_date", todayISO());
  else if (params.status && (ORDER_STATUSES as readonly string[]).includes(params.status)) {
    query = query.eq("order_status", params.status);
  }

  if (params.payment === "unpaid" || params.payment === "partial" || params.payment === "paid") {
    query = query.eq("payment_status", params.payment);
  } else if (params.payment === "due") {
    query = query.gt("balance_due", 0).neq("order_status", "cancelled");
  }

  switch (params.sort) {
    case "oldest":
      query = query.order("order_date", { ascending: true }).order("order_number", { ascending: true });
      break;
    case "delivery_asc":
      query = query.order("delivery_date", { ascending: true });
      break;
    case "delivery_desc":
      query = query.order("delivery_date", { ascending: false });
      break;
    case "balance_desc":
      query = query.order("balance_due", { ascending: false });
      break;
    default:
      query = query.order("order_number", { ascending: false });
  }

  const { data, count, error } = await query.range(start, end);
  if (error) throw new Error(`Could not load orders: ${error.message}`);
  return paginate(data, count, page);
}

export async function getOrder(id: string): Promise<OrderOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("order_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load order: ${error.message}`);
  return data;
}

export async function paymentsFor(orderId: string): Promise<OrderPayment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_payments")
    .select("*")
    .eq("order_id", orderId)
    .order("payment_date", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load payments: ${error.message}`);
  return data ?? [];
}

export async function ordersForCustomer(customerId: string): Promise<OrderOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_overview")
    .select("*")
    .eq("customer_id", customerId)
    .order("order_number", { ascending: false });
  if (error) throw new Error(`Could not load orders: ${error.message}`);
  return data ?? [];
}

export async function recentOrders(limit = 6): Promise<OrderOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_overview")
    .select("*")
    .order("order_number", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load recent orders: ${error.message}`);
  return data ?? [];
}

/** Open orders due within `days` days, plus anything already overdue. */
export async function upcomingDeliveries(days = 7, limit = 8): Promise<OrderOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_overview")
    .select("*")
    .in("order_status", OPEN_STATUSES)
    .lte("delivery_date", addDaysISO(todayISO(), days))
    .order("delivery_date", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`Could not load deliveries: ${error.message}`);
  return data ?? [];
}

/** Orders that used a given measurement record. */
export async function ordersUsingMeasurement(recordId: string): Promise<OrderOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_overview")
    .select("*")
    .eq("measurement_record_id", recordId)
    .order("order_number", { ascending: false });
  if (error) throw new Error(`Could not load orders: ${error.message}`);
  return data ?? [];
}
