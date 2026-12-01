"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Loader2, Phone, Plus, Ruler, Search, UserPlus } from "lucide-react";

import { OrderStatusBadge } from "@/components/common/status-badge";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useSearch } from "@/hooks/use-search";
import { customerCode, formatDate, formatPhone, orderCode } from "@/lib/format";
import { garmentLabel } from "@/lib/garments";
import { cn } from "@/lib/utils";

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data, loading, error } = useSearch(query);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable=true]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const hasQuery = query.trim().length > 0;
  const noResults = hasQuery && !loading && !error && data.customers.length === 0 && data.orders.length === 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full max-w-md items-center gap-2.5 rounded-lg border bg-card px-3 text-left text-[13px] text-muted-foreground shadow-xs transition-colors hover:border-input hover:text-foreground"
        aria-label="Search customers and orders"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="truncate">
          <span className="sm:hidden">Search</span>
          <span className="hidden sm:inline">Search by mobile number, name or order #</span>
        </span>
        <kbd className="ml-auto hidden h-5 items-center rounded border bg-subtle px-1.5 font-sans text-[10px] font-medium text-muted-foreground sm:inline-flex">
          Ctrl K
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
        title="Search"
        description="Find a customer by mobile number or name, or an order by number"
        className="sm:max-w-xl"
      >
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Mobile number, customer name, C-0012 or #1024"
            autoFocus
          />
          <CommandList className="max-h-[420px]">
            {!hasQuery ? (
              <>
                <div className="flex items-center gap-2 px-3 py-3 text-xs text-muted-foreground">
                  <Phone className="size-3.5" />
                  Tip: type the last few digits of a mobile number to find a returning customer.
                </div>
                <CommandSeparator />
                <CommandGroup heading="Quick actions">
                  <CommandItem onSelect={() => go("/customers/new")}>
                    <UserPlus className="text-muted-foreground" /> Add customer
                  </CommandItem>
                  <CommandItem onSelect={() => go("/measurements/new")}>
                    <Ruler className="text-muted-foreground" /> Add measurements
                  </CommandItem>
                  <CommandItem onSelect={() => go("/orders/new")}>
                    <Plus className="text-muted-foreground" /> Create order
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}

            {hasQuery && loading && data.customers.length === 0 && data.orders.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-[13px] text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Searching…
              </div>
            ) : null}

            {error ? <p className="py-8 text-center text-[13px] text-destructive">Search failed. Check your connection.</p> : null}

            {noResults ? (
              <div className="px-4 py-8 text-center">
                <p className="text-[13px] text-foreground">No matches for “{query.trim()}”</p>
                <button
                  type="button"
                  onClick={() => go(`/customers/new${/^[\d\s+-]+$/.test(query) ? `?phone=${encodeURIComponent(query.trim())}` : ""}`)}
                  className="mt-2 text-[13px] font-medium text-primary hover:underline"
                >
                  Register a new customer
                </button>
              </div>
            ) : null}

            {data.customers.length > 0 ? (
              <CommandGroup heading="Customers">
                {data.customers.map((c) => (
                  <CommandItem key={c.id} value={`c-${c.id}`} onSelect={() => go(`/customers/${c.id}`)} className="py-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-card text-[11px] font-semibold">
                      {c.full_name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium">{c.full_name}</span>
                        <span className="num text-[11px] text-muted-foreground">{customerCode(c.customer_number)}</span>
                      </span>
                      <span className="num block truncate text-xs text-muted-foreground">
                        {formatPhone(c.phone)}
                        {c.city ? ` · ${c.city}` : ""}
                        {c.last_measurement_at ? ` · measured ${formatDate(c.last_measurement_at)}` : " · no measurements yet"}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {data.orders.length > 0 ? (
              <CommandGroup heading="Orders">
                {data.orders.map((o) => (
                  <CommandItem key={o.id} value={`o-${o.id}`} onSelect={() => go(`/orders/${o.id}`)} className="py-2">
                    <ClipboardList className="text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[13px]">
                        <span className="num font-medium">{orderCode(o.order_number)}</span>
                        <span className="truncate">{o.customer_name}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {garmentLabel(o.garment_type, o.custom_garment_name)} · due {formatDate(o.delivery_date)}
                      </span>
                    </span>
                    <OrderStatusBadge status={o.order_status} className={cn("shrink-0")} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
          <div className="flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ to move</span>
            <span>Enter to open</span>
            <span className="ml-auto">Esc to close</span>
          </div>
        </Command>
      </CommandDialog>
    </>
  );
}
