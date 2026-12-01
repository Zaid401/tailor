import Link from "next/link";

import { OrderStatusBadge, PaymentStatusBadge } from "@/components/common/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { OrderOverview } from "@/lib/data/types";
import { daysUntil, formatCurrency, formatDate, orderCode } from "@/lib/format";
import { garmentLabel } from "@/lib/garments";
import { cn } from "@/lib/utils";

const OPEN = new Set(["pending", "in_progress", "ready"]);

/** Orders table used on the order list and the customer profile. */
export function OrdersTable({ orders, showCustomer = true }: { orders: OrderOverview[]; showCustomer?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Order</TableHead>
          {showCustomer ? <TableHead>Customer</TableHead> : null}
          <TableHead className="hidden md:table-cell">Garment</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Qty</TableHead>
          <TableHead className="hidden lg:table-cell">Ordered</TableHead>
          <TableHead>Delivery</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Total</TableHead>
          <TableHead className="hidden text-right md:table-cell">Balance</TableHead>
          <TableHead className="hidden xl:table-cell">Payment</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((o) => {
          const overdue = OPEN.has(o.order_status ?? "") && daysUntil(o.delivery_date ?? "") < 0;
          return (
            <TableRow key={o.id} className="relative">
              <TableCell className="num font-medium">
                <Link href={`/orders/${o.id}`} className="after:absolute after:inset-0">
                  {orderCode(o.order_number)}
                </Link>
              </TableCell>
              {showCustomer ? (
                <TableCell className="max-w-48">
                  <span className="block truncate">{o.customer_name}</span>
                </TableCell>
              ) : null}
              <TableCell className="hidden max-w-44 truncate text-muted-foreground md:table-cell">
                {garmentLabel(o.garment_type ?? "", o.custom_garment_name)}
              </TableCell>
              <TableCell className="num hidden text-right lg:table-cell">{o.quantity}</TableCell>
              <TableCell className="num hidden text-muted-foreground lg:table-cell">{formatDate(o.order_date)}</TableCell>
              <TableCell className={cn("num", overdue && "font-medium text-destructive")}>
                {formatDate(o.delivery_date)}
                {overdue ? <span className="block text-[11px] font-normal">Overdue</span> : null}
              </TableCell>
              <TableCell className="num hidden text-right sm:table-cell">{formatCurrency(o.total_amount)}</TableCell>
              <TableCell
                className={cn(
                  "num hidden text-right md:table-cell",
                  Number(o.balance_due) > 0 && o.order_status !== "cancelled" ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {formatCurrency(o.balance_due)}
              </TableCell>
              <TableCell className="hidden xl:table-cell">
                <PaymentStatusBadge status={o.payment_status} />
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={o.order_status} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
