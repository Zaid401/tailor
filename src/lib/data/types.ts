import type { Tables } from "@/types/database";

export type CustomerRow = Tables<"customers">;
export type CustomerOverview = Tables<"customer_overview">;
export type MeasurementRecord = Tables<"measurement_records">;
export type MeasurementOverview = Tables<"measurement_overview">;
export type MeasurementAuditLog = Tables<"measurement_audit_logs">;
export type OrderOverview = Tables<"order_overview">;
export type OrderPayment = Tables<"order_payments">;
export type ShopSettings = Tables<"shop_settings">;

export interface Paginated<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export const PAGE_SIZE = 20;

export function paginate<T>(rows: T[] | null, total: number | null, page: number, pageSize = PAGE_SIZE): Paginated<T> {
  const t = total ?? 0;
  return { rows: rows ?? [], total: t, page, pageSize, pageCount: Math.max(1, Math.ceil(t / pageSize)) };
}

export function range(page: number, pageSize = PAGE_SIZE): [number, number] {
  const from = (page - 1) * pageSize;
  return [from, from + pageSize - 1];
}

export interface DashboardStats {
  total_customers: number;
  new_customers_month: number;
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  upcoming_deliveries: number;
  overdue_deliveries: number;
  outstanding_balance: number;
}
