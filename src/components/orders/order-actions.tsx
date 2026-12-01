"use client";

import Link from "next/link";
import { useState } from "react";
import { MoreHorizontal, Pencil, Trash2, User } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteOrder, deletePayment } from "@/lib/actions/orders";
import { formatCurrency, orderCode } from "@/lib/format";

export function OrderActions({
  orderId,
  orderNumber,
  customerId,
  paymentCount,
}: {
  orderId: string;
  orderNumber: number;
  customerId: string;
  paymentCount: number;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More actions">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={`/orders/${orderId}/edit`}>
              <Pencil /> Edit order
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/customers/${customerId}`}>
              <User /> View customer
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> Delete order
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete order ${orderCode(orderNumber)}?`}
        confirmLabel="Delete order"
        confirmText={paymentCount > 0 ? "delete" : undefined}
        description={
          <>
            <p>The order will be removed permanently. The customer&apos;s measurements are not affected.</p>
            {paymentCount > 0 ? (
              <p className="text-foreground">
                Its <strong className="num font-medium">{paymentCount} payment record{paymentCount === 1 ? "" : "s"}</strong> will be
                deleted too. To stop work on an order but keep its history, cancel it instead.
              </p>
            ) : null}
          </>
        }
        onConfirm={() => deleteOrder(orderId)}
      />
    </>
  );
}

export function DeletePaymentButton({ paymentId, orderId, amount }: { paymentId: string; orderId: string; amount: number }) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon-xs" aria-label="Remove payment" className="text-muted-foreground hover:text-destructive">
          <Trash2 />
        </Button>
      }
      title="Remove this payment?"
      confirmLabel="Remove payment"
      description={
        <p>
          Removes the <span className="num font-medium text-foreground">{formatCurrency(amount)}</span> entry. Use this only to correct
          a mistake — the balance will go up by the same amount.
        </p>
      }
      onConfirm={() => deletePayment(paymentId, orderId)}
    />
  );
}
