import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList, MoreHorizontal, Pencil, Phone, Plus, Printer, Ruler } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { DetailList, Panel } from "@/components/common/panel";
import { CustomerDangerMenu } from "@/components/customers/customer-danger-menu";
import { GarmentHistory, groupByGarment } from "@/components/measurements/garment-history";
import { OrdersTable } from "@/components/orders/orders-table";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { measurementsForCustomer } from "@/lib/data/measurements";
import { ordersForCustomer } from "@/lib/data/orders";
import { customerCode, formatCurrency, formatDate, formatPhone } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export async function generateMetadata({ params }: PageProps<"/customers/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Customer" };
  const c = await getCustomer(id);
  return { title: c?.full_name ?? "Customer" };
}

export default async function CustomerProfilePage({ params }: PageProps<"/customers/[id]">) {
  await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [customer, measurements, orders] = await Promise.all([
    getCustomer(id),
    measurementsForCustomer(id),
    ordersForCustomer(id),
  ]);
  if (!customer) notFound();

  const groups = groupByGarment(measurements);
  const billable = orders.filter((o) => o.order_status !== "cancelled");
  const billed = billable.reduce((s, o) => s + Number(o.total_amount ?? 0), 0);
  const paid = billable.reduce((s, o) => s + Number(o.paid_amount ?? 0), 0);
  const openOrders = orders.filter((o) => ["pending", "in_progress", "ready"].includes(o.order_status ?? "")).length;

  return (
    <>
      <PageHeader
        back={{ href: "/customers", label: "Customers" }}
        title={customer.full_name}
        meta={
          <>
            <span className="num rounded bg-secondary px-1.5 py-0.5 font-medium text-foreground">
              {customerCode(customer.customer_number)}
            </span>
            <a href={`tel:+91${customer.phone}`} className="num inline-flex items-center gap-1 hover:text-foreground">
              <Phone className="size-3" />
              {formatPhone(customer.phone)}
            </a>
            <span>Registered {formatDate(customer.created_at)}</span>
          </>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/print/customers/${customer.id}`} target="_blank" rel="noopener">
                <Printer /> Print measurements
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/orders/new?customer=${customer.id}`}>
                <Plus /> New order
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/measurements/new?customer=${customer.id}`}>
                <Ruler /> Add measurement
              </Link>
            </Button>
            <CustomerDangerMenu
              customerId={customer.id!}
              name={customer.full_name ?? ""}
              measurementCount={measurements.length}
              orderCount={orders.length}
              trigger={
                <Button variant="ghost" size="icon" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              }
            />
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <Panel
            title="Measurements"
            description={
              groups.length
                ? "Latest version of each garment. Older versions are kept and can be copied."
                : "No measurements recorded yet"
            }
            flush
          >
            {groups.length === 0 ? (
              <EmptyState
                compact
                icon={Ruler}
                title="No measurements yet"
                description="Take this customer's measurements once — they'll be here every time they visit."
                action={
                  <Button asChild size="sm">
                    <Link href={`/measurements/new?customer=${customer.id}`}>
                      <Ruler /> Add measurement
                    </Link>
                  </Button>
                }
              />
            ) : (
              groups.map((versions) => <GarmentHistory key={versions[0].garment_key} versions={versions} />)
            )}
          </Panel>

          <Panel title="Orders" description={orders.length ? `${orders.length} total · ${openOrders} open` : undefined} flush>
            {orders.length === 0 ? (
              <EmptyState
                compact
                icon={ClipboardList}
                title="No orders yet"
                description="Measurements can be saved without an order. Create one when the customer is ready."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/orders/new?customer=${customer.id}`}>
                      <Plus /> Create order
                    </Link>
                  </Button>
                }
              />
            ) : (
              <OrdersTable orders={orders} showCustomer={false} />
            )}
          </Panel>
        </div>

        <aside className="space-y-5">
          <Panel
            title="Customer information"
            flush
            actions={
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link href={`/customers/${customer.id}/edit`}>
                  <Pencil /> Edit
                </Link>
              </Button>
            }
          >
            <DetailList
              items={[
                { label: "Mobile", value: <span className="num">{formatPhone(customer.phone)}</span> },
                {
                  label: "Alternate",
                  value: customer.alternate_phone ? <span className="num">{formatPhone(customer.alternate_phone)}</span> : "—",
                },
                { label: "Address", value: customer.address || "—" },
                { label: "City", value: customer.city || "—" },
                { label: "Registered", value: <span className="num">{formatDate(customer.created_at)}</span> },
                { label: "Last visit", value: <span className="num">{formatDate(customer.last_visit_at)}</span> },
              ]}
            />
            {customer.notes ? (
              <div className="border-t px-4 py-3">
                <p className="mb-1 text-xs text-muted-foreground">Notes</p>
                <p className="text-[13px] whitespace-pre-line text-foreground">{customer.notes}</p>
              </div>
            ) : null}
          </Panel>

          <Panel title="Account" flush>
            <DetailList
              items={[
                { label: "Orders", value: <span className="num">{orders.length}</span> },
                { label: "Billed", value: <span className="num">{formatCurrency(billed)}</span> },
                { label: "Received", value: <span className="num">{formatCurrency(paid)}</span> },
                {
                  label: "Balance due",
                  value: (
                    <span className={billed - paid > 0 ? "num font-semibold text-foreground" : "num text-muted-foreground"}>
                      {formatCurrency(billed - paid)}
                    </span>
                  ),
                },
              ]}
            />
          </Panel>
        </aside>
      </div>
    </>
  );
}
