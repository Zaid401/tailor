import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Pencil, Phone, Printer, Receipt, Ruler } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FlashToast } from "@/components/common/flash-toast";
import { PageHeader } from "@/components/common/page-header";
import { DetailList, Panel } from "@/components/common/panel";
import { OrderStatusBadge, PaymentStatusBadge, Tag } from "@/components/common/status-badge";
import { MeasurementValues } from "@/components/measurements/measurement-values";
import { DeletePaymentButton, OrderActions } from "@/components/orders/order-actions";
import { OrderStatusControl } from "@/components/orders/order-status-control";
import { PaymentDialog } from "@/components/orders/payment-dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { getMeasurement } from "@/lib/data/measurements";
import { getOrder, paymentsFor } from "@/lib/data/orders";
import {
  customerCode,
  daysUntil,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPhone,
  orderCode,
  relativeDays,
} from "@/lib/format";
import { garmentLabel, parseMeasurementEntries } from "@/lib/garments";
import { isUuid, param } from "@/lib/ids";
import { cn } from "@/lib/utils";
import { ORDER_STATUSES, PAYMENT_METHOD_LABELS, type OrderStatus, type PaymentMethod } from "@/lib/validations/order";

export async function generateMetadata({ params }: PageProps<"/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Order" };
  const order = await getOrder(id);
  return { title: order ? `Order ${orderCode(order.order_number)}` : "Order" };
}

export default async function OrderDetailPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();

  const order = await getOrder(id);
  if (!order) notFound();
  const [payments, measurement] = await Promise.all([
    paymentsFor(id),
    order.measurement_record_id ? getMeasurement(order.measurement_record_id) : null,
  ]);

  const status = (ORDER_STATUSES as readonly string[]).includes(order.order_status ?? "")
    ? (order.order_status as OrderStatus)
    : "pending";
  const total = Number(order.total_amount ?? 0);
  const paid = Number(order.paid_amount ?? 0);
  const balance = Number(order.balance_due ?? 0);
  const open = ["pending", "in_progress", "ready"].includes(status);
  const due = daysUntil(order.delivery_date ?? "");
  const garment = garmentLabel(order.garment_type ?? "", order.custom_garment_name);

  return (
    <>
      <FlashToast message={param(sp.created) ? "Order created" : null} />
      <PageHeader
        back={{ href: "/orders", label: "Orders" }}
        title={
          <span className="flex items-center gap-2.5">
            <span className="num">Order {orderCode(order.order_number)}</span>
            <OrderStatusBadge status={status} />
          </span>
        }
        meta={
          <>
            <Link href={`/customers/${order.customer_id}`} className="font-medium text-foreground hover:underline">
              {order.customer_name}
            </Link>
            <a href={`tel:+91${order.customer_phone}`} className="num inline-flex items-center gap-1 hover:text-foreground">
              <Phone className="size-3" /> {formatPhone(order.customer_phone)}
            </a>
            <span className="num">Created {formatDateTime(order.created_at)}</span>
          </>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/orders/${id}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
            <OrderActions
              orderId={id}
              orderNumber={order.order_number ?? 0}
              customerId={order.customer_id!}
              paymentCount={payments.length}
            />
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <Panel title="Order details" flush>
            <DetailList
              items={[
                {
                  label: "Garment",
                  value: (
                    <span>
                      {garment}
                      <span className="num text-muted-foreground"> × {order.quantity}</span>
                    </span>
                  ),
                },
                { label: "Fabric", value: order.fabric_description || "—" },
                {
                  label: "Special instructions",
                  value: order.special_instructions ? (
                    <span className="whitespace-pre-line">{order.special_instructions}</span>
                  ) : (
                    "—"
                  ),
                },
                { label: "Order date", value: <span className="num">{formatDate(order.order_date)}</span> },
                {
                  label: "Delivery date",
                  value: (
                    <span className="num">
                      {formatDate(order.delivery_date)}
                      {open ? (
                        <span className={cn("ml-2 text-xs", due < 0 ? "font-medium text-destructive" : "text-muted-foreground")}>
                          {relativeDays(order.delivery_date ?? "")}
                        </span>
                      ) : null}
                    </span>
                  ),
                },
                ...(order.delivered_at
                  ? [{ label: "Delivered", value: <span className="num">{formatDateTime(order.delivered_at)}</span> }]
                  : []),
              ]}
            />
          </Panel>

          <Panel
            title="Measurements for this order"
            description={
              measurement
                ? `${garmentLabel(measurement.garment_type ?? "", measurement.custom_garment_name)} v${measurement.version_number} · measured ${formatDate(measurement.created_at)}`
                : undefined
            }
            actions={
              measurement ? (
                <>
                  <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                    <Link href={`/print/measurements/${measurement.id}`} target="_blank" rel="noopener">
                      <Printer /> Print
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                    <Link href={`/measurements/${measurement.id}`}>
                      <ExternalLink /> Open
                    </Link>
                  </Button>
                </>
              ) : null
            }
            flush={!measurement}
          >
            {measurement ? (
              <>
                {!measurement.is_latest ? (
                  <p className="mb-3 text-xs text-muted-foreground">
                    <Tag tone="warning">Older version</Tag> A newer {garmentLabel(measurement.garment_type ?? "", measurement.custom_garment_name)}{" "}
                    measurement exists for this customer. The order keeps the version it was created with.
                  </p>
                ) : null}
                <MeasurementValues entries={parseMeasurementEntries(measurement.measurements)} unit={measurement.measurement_unit ?? "in"} dense />
                {measurement.notes ? (
                  <p className="mt-2.5 rounded-md bg-subtle px-3 py-2 text-[13px]">
                    <span className="text-muted-foreground">Notes: </span>
                    {measurement.notes}
                  </p>
                ) : null}
              </>
            ) : (
              <EmptyState
                compact
                icon={Ruler}
                title="No measurement record linked"
                description="Link one by editing the order, or take new measurements for this customer."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/orders/${id}/edit`}>Link measurements</Link>
                  </Button>
                }
              />
            )}
          </Panel>

          <Panel title="Payments" flush actions={<PaymentDialog orderId={id} balance={balance} />}>
            {payments.length === 0 ? (
              <EmptyState compact icon={Receipt} title="No payments recorded" description="Record the advance or any payment received." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="hidden sm:table-cell">Note</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-10">
                      <span className="sr-only">Remove</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="num">{formatDate(p.payment_date)}</TableCell>
                      <TableCell>{PAYMENT_METHOD_LABELS[p.payment_method as PaymentMethod] ?? p.payment_method}</TableCell>
                      <TableCell className="hidden max-w-56 truncate text-muted-foreground sm:table-cell">{p.notes || "—"}</TableCell>
                      <TableCell className="num text-right font-medium">{formatCurrency(p.amount)}</TableCell>
                      <TableCell>
                        <DeletePaymentButton paymentId={p.id} orderId={id} amount={Number(p.amount)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter className="bg-subtle">
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={2} className="text-muted-foreground sm:hidden">
                      Received
                    </TableCell>
                    <TableCell colSpan={3} className="hidden text-muted-foreground sm:table-cell">
                      Received
                    </TableCell>
                    <TableCell className="num text-right font-semibold">{formatCurrency(paid)}</TableCell>
                    <TableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </Panel>
        </div>

        <aside className="space-y-5">
          <Panel title="Status" flush>
            <OrderStatusControl orderId={id} status={status} />
          </Panel>

          <Panel title="Payment summary" flush actions={<PaymentStatusBadge status={order.payment_status} />}>
            <dl className="divide-y text-[13px]">
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Total price</dt>
                <dd className="num">{formatCurrency(total)}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Received</dt>
                <dd className="num">{formatCurrency(paid)}</dd>
              </div>
              <div className="flex items-baseline justify-between px-4 py-3">
                <dt className="font-medium">Balance due</dt>
                <dd className={cn("num text-lg font-semibold", balance > 0 && status !== "cancelled" ? "text-foreground" : "text-muted-foreground")}>
                  {formatCurrency(balance)}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Customer" flush>
            <DetailList
              items={[
                {
                  label: "Name",
                  value: (
                    <Link href={`/customers/${order.customer_id}`} className="font-medium hover:underline">
                      {order.customer_name}
                    </Link>
                  ),
                },
                { label: "ID", value: <span className="num">{customerCode(order.customer_number)}</span> },
                { label: "Mobile", value: <span className="num">{formatPhone(order.customer_phone)}</span> },
              ]}
            />
          </Panel>
        </aside>
      </div>
    </>
  );
}
