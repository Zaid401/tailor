"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, MoreHorizontal, Pencil, Plus, Ruler, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteCustomerButton } from "./delete-customer-button";

interface CustomerRowActionsProps {
  id: string;
  name: string;
  orderCount: number;
  measurementCount: number;
}

export function CustomerRowActions({ id, name, orderCount, measurementCount }: CustomerRowActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="relative z-10 flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/customers/${id}`}>
              <Eye /> View profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/customers/${id}/edit`}>
              <Pencil /> Edit details
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={`/measurements/new?customer=${id}`}>
              <Ruler /> Add measurements
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/orders/new?customer=${id}`}>
              <Plus /> Create order
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Rendered outside the menu so it survives the menu closing. */}
      <DeleteCustomerButton
        customerId={id}
        name={name}
        measurementCount={measurementCount}
        orderCount={orderCount}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </div>
  );
}
