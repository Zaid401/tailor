import { NextResponse, type NextRequest } from "next/server";

import { getAuthedClient } from "@/lib/auth";
import { escapeLike } from "@/lib/ids";
import { phoneSearchDigits } from "@/lib/phone";

export interface SearchCustomer {
  id: string;
  full_name: string;
  phone: string;
  alternate_phone: string | null;
  customer_number: number;
  city: string | null;
  total_orders: number;
  last_measurement_at: string | null;
}

export interface SearchOrder {
  id: string;
  order_number: number;
  customer_name: string;
  garment_type: string;
  custom_garment_name: string | null;
  order_status: string;
  delivery_date: string;
}

export interface SearchResponse {
  customers: SearchCustomer[];
  orders: SearchOrder[];
}

const CUSTOMER_COLUMNS =
  "id, full_name, phone, alternate_phone, customer_number, city, total_orders, last_measurement_at";
const ORDER_COLUMNS = "id, order_number, customer_name, garment_type, custom_garment_name, order_status, delivery_date";

/**
 * Global search: mobile number first (the fastest way to find a returning
 * customer), then customer code (C-0012), order number (#1024) and name.
 * Runs as the signed-in user, so RLS scopes every result.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedClient();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { supabase } = auth;

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const scope = request.nextUrl.searchParams.get("scope"); // "customers" limits to customers
  const empty: SearchResponse = { customers: [], orders: [] };
  if (!q) return NextResponse.json(empty);

  const customerLimit = scope === "customers" ? 10 : 6;
  const wantOrders = scope !== "customers";

  const orderNo = /^#\s*(\d{1,7})$/.exec(q)?.[1] ?? (/^\d{3,7}$/.test(q) ? q : null);
  const customerNo = /^c-?(\d{1,6})$/i.exec(q)?.[1] ?? null;
  const digits = q.startsWith("#") ? null : phoneSearchDigits(q);

  let customers: SearchCustomer[] = [];
  let orders: SearchOrder[] = [];

  if (customerNo) {
    const { data } = await supabase
      .from("customer_overview")
      .select(CUSTOMER_COLUMNS)
      .eq("customer_number", Number(customerNo))
      .limit(1);
    customers = (data ?? []) as SearchCustomer[];
  } else if (digits) {
    const { data } = await supabase
      .from("customer_overview")
      .select(CUSTOMER_COLUMNS)
      .or(`phone.ilike.%${digits}%,alternate_phone.ilike.%${digits}%`)
      .order("last_visit_at", { ascending: false })
      .limit(customerLimit);
    // Numbers that start with what was typed rank above mid-number matches.
    customers = ((data ?? []) as SearchCustomer[]).sort(
      (a, b) => Number(!a.phone.startsWith(digits)) - Number(!b.phone.startsWith(digits)),
    );
  } else if (!q.startsWith("#")) {
    const { data } = await supabase
      .from("customer_overview")
      .select(CUSTOMER_COLUMNS)
      .ilike("full_name", `%${escapeLike(q)}%`)
      .order("last_visit_at", { ascending: false })
      .limit(customerLimit);
    customers = (data ?? []) as SearchCustomer[];
  }

  if (wantOrders) {
    if (orderNo) {
      const { data } = await supabase.from("order_overview").select(ORDER_COLUMNS).eq("order_number", Number(orderNo)).limit(1);
      orders = (data ?? []) as SearchOrder[];
    } else if (!digits && !customerNo && q.length >= 2) {
      const { data } = await supabase
        .from("order_overview")
        .select(ORDER_COLUMNS)
        .ilike("customer_name", `%${escapeLike(q)}%`)
        .order("order_number", { ascending: false })
        .limit(4);
      orders = (data ?? []) as SearchOrder[];
    }
  }

  return NextResponse.json({ customers, orders } satisfies SearchResponse, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
