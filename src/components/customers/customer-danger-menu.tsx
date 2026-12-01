"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteCustomerButton } from "./delete-customer-button";

interface Props {
  customerId: string;
  name: string;
  measurementCount: number;
  orderCount: number;
  trigger: React.ReactNode;
}

/** "More" menu on the customer profile: edit and delete. */
export function CustomerDangerMenu({ customerId, name, measurementCount, orderCount, trigger }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={`/customers/${customerId}/edit`}>
              <Pencil /> Edit customer
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> Delete customer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteCustomerButton
        customerId={customerId}
        name={name}
        measurementCount={measurementCount}
        orderCount={orderCount}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </>
  );
}
