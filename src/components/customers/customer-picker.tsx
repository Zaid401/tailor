"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSearch } from "@/hooks/use-search";
import { customerCode, formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PickedCustomer {
  id: string;
  full_name: string;
  phone: string;
  customer_number: number;
}

interface CustomerPickerProps {
  value: PickedCustomer | null;
  onChange: (customer: PickedCustomer) => void;
  invalid?: boolean;
  id?: string;
  /** Path to come back to after registering a new customer (customer id is appended by the user flow). */
  newCustomerHref?: string;
}

/** Search-as-you-type customer selector; mobile numbers work best. */
export function CustomerPicker({ value, onChange, invalid, id, newCustomerHref = "/customers/new" }: CustomerPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data, loading } = useSearch(query, "customers");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className={cn("h-9 w-full justify-between bg-card px-2.5 font-normal", !value && "text-muted-foreground")}
        >
          {value ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium text-foreground">{value.full_name}</span>
              <span className="num shrink-0 text-xs text-muted-foreground">
                {formatPhone(value.phone)} · {customerCode(value.customer_number)}
              </span>
            </span>
          ) : (
            "Search by mobile number or name…"
          )}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Mobile number or name" autoFocus />
          <CommandList>
            {!query.trim() ? (
              <p className="px-3 py-5 text-center text-xs text-muted-foreground">Start typing a mobile number or name.</p>
            ) : loading && data.customers.length === 0 ? (
              <p className="flex items-center justify-center gap-2 px-3 py-5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Searching…
              </p>
            ) : data.customers.length === 0 ? (
              <div className="px-3 py-5 text-center">
                <p className="text-xs text-muted-foreground">No customer found.</p>
                <Link href={newCustomerHref} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  <UserPlus className="size-3.5" /> Register new customer
                </Link>
              </div>
            ) : (
              <CommandGroup>
                {data.customers.map((c) => (
                  <CommandItem
                    key={c.id}
                    value={c.id}
                    onSelect={() => {
                      onChange({ id: c.id, full_name: c.full_name, phone: c.phone, customer_number: c.customer_number });
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{c.full_name}</span>
                      <span className="num block text-xs text-muted-foreground">
                        {formatPhone(c.phone)} · {customerCode(c.customer_number)}
                        {c.city ? ` · ${c.city}` : ""}
                      </span>
                    </span>
                    {value?.id === c.id ? <Check className="text-primary" /> : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
