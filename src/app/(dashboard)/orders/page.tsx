import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus, SearchX } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FlashToast } from "@/components/common/flash-toast";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { ClearFilters, UrlSearchInput, UrlSelect } from "@/components/common/url-filters";
import { OrdersTable } from "@/components/orders/orders-table";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { listOrders, type OrderSort } from "@/lib/data/orders";
import { pageParam, param } from "@/lib/ids";

export const metadata: Metadata = { title: "Orders" };

const STATUS_OPTIONS = [
  { value: "open", label: "Open (not delivered)" },
  { value: "overdue", label: "Overdue" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "ready", label: "Ready" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS = [
  { value: "due", label: "Balance due" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partial", label: "Partly paid" },
  { value: "paid", label: "Fully paid" },
];

const SORTS: { value: OrderSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "delivery_asc", label: "Delivery: soonest" },
  { value: "delivery_desc", label: "Delivery: latest" },
  { value: "balance_desc", label: "Highest balance" },
];

export default async function OrdersPage({ searchParams }: PageProps<"/orders">) {
  await requireUser();
  const sp = await searchParams;
  const q = param(sp.q);
  const status = param(sp.status);
  const payment = param(sp.payment);
  const sortParam = param(sp.sort);
  const sort = (SORTS.some((s) => s.value === sortParam) ? sortParam : "newest") as OrderSort;
  const page = pageParam(sp.page);

  const result = await listOrders({ q, status, payment, sort, page });
  const filtered = Boolean(q || status || payment);

  return (
    <>
      <FlashToast message={param(sp.deleted) ? "Order deleted" : null} />
      <PageHeader
        title="Orders"
        description={`${result.total.toLocaleString("en-IN")} ${filtered ? "matching " : ""}order${result.total === 1 ? "" : "s"}`}
        actions={
          <Button asChild>
            <Link href="/orders/new">
              <Plus /> Create order
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <UrlSearchInput placeholder="Order #, customer name or mobile" className="lg:max-w-sm" />
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <UrlSelect name="status" placeholder="Status" allLabel="All statuses" options={STATUS_OPTIONS} />
          <UrlSelect name="payment" placeholder="Payment" allLabel="Any payment" options={PAYMENT_OPTIONS} />
          <UrlSelect name="sort" placeholder="Sort" options={SORTS} defaultValue="newest" />
          <ClearFilters names={["q", "status", "payment", "sort"]} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {result.rows.length === 0 ? (
          filtered ? (
            <EmptyState icon={SearchX} title="No orders match these filters" description="Try a different order number, name or filter." />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No orders yet"
              description="Create an order to track delivery dates and payments."
              action={
                <Button asChild>
                  <Link href="/orders/new">
                    <Plus /> Create order
                  </Link>
                </Button>
              }
            />
          )
        ) : (
          <>
            <OrdersTable orders={result.rows} />
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              basePath="/orders"
              searchParams={sp}
              noun="orders"
            />
          </>
        )}
      </div>
    </>
  );
}
