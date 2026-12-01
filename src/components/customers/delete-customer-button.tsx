"use client";

import { Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteCustomer } from "@/lib/actions/customers";

interface Props {
  customerId: string;
  name: string;
  measurementCount: number;
  orderCount: number;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function DeleteCustomerButton({ customerId, name, measurementCount, orderCount, trigger, open, onOpenChange }: Props) {
  const controlled = open !== undefined;
  const hasHistory = measurementCount > 0 || orderCount > 0;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        controlled ? undefined : trigger ?? (
          <Button variant="destructive">
            <Trash2 /> Delete customer
          </Button>
        )
      }
      title={`Delete ${name}?`}
      confirmLabel="Delete customer"
      confirmText={hasHistory ? "delete" : undefined}
      description={
        <>
          <p>This permanently removes the customer from your register.</p>
          {hasHistory ? (
            <p className="text-foreground">
              Their{" "}
              <strong className="num font-medium">
                {measurementCount} measurement record{measurementCount === 1 ? "" : "s"}
              </strong>{" "}
              and{" "}
              <strong className="num font-medium">
                {orderCount} order{orderCount === 1 ? "" : "s"}
              </strong>{" "}
              (with payments) will be deleted too. This cannot be undone.
            </p>
          ) : null}
        </>
      }
      onConfirm={() => deleteCustomer(customerId)}
    />
  );
}
