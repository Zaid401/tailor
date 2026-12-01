import "server-only";

import { cache } from "react";

import { todayISO } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { DashboardStats, ShopSettings } from "./types";

/** The owner's shop settings (memoised per request: layout + page share one query). */
export const getShopSettings = cache(async (): Promise<ShopSettings | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("shop_settings").select("*").maybeSingle();
  if (error) throw new Error(`Could not load shop settings: ${error.message}`);
  return data;
});

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dashboard_stats", { p_today: todayISO() });
  if (error) throw new Error(`Could not load dashboard figures: ${error.message}`);
  const s = (data ?? {}) as Partial<Record<keyof DashboardStats, number | string>>;
  const n = (k: keyof DashboardStats) => Number(s[k] ?? 0);
  return {
    total_customers: n("total_customers"),
    new_customers_month: n("new_customers_month"),
    total_orders: n("total_orders"),
    pending_orders: n("pending_orders"),
    completed_orders: n("completed_orders"),
    upcoming_deliveries: n("upcoming_deliveries"),
    overdue_deliveries: n("overdue_deliveries"),
    outstanding_balance: n("outstanding_balance"),
  };
}
