import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  CircleCheckBig,
  Clock,
  FileText,
  ListOrdered,
  Package,
  Phone,
  Plus,
  Ruler,
  Search,
  ShoppingBag,
  UserPlus,
  Users,
} from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { recentCustomers } from "@/lib/data/customers";
import { recentOrders, upcomingDeliveries } from "@/lib/data/orders";
import { getDashboardStats, getShopSettings } from "@/lib/data/settings";
import {
  customerCode,
  daysUntil,
  formatCurrency,
  formatDate,
  formatLongDate,
  formatPhone,
  initials,
  orderCode,
  relativeDays,
  todayISO,
} from "@/lib/format";
import { garmentLabel } from "@/lib/garments";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

function Avatar({ name, className }: { name: string | null | undefined; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground",
        className,
      )}
      aria-hidden
    >
      {initials(name).slice(0, 1)}
    </span>
  );
}

export default async function DashboardPage() {
  await requireUser();
  const [stats, customers, orders, deliveries, settings] = await Promise.all([
    getDashboardStats(),
    recentCustomers(5),
    recentOrders(5),
    upcomingDeliveries(7, 5),
    getShopSettings(),
  ]);

  const today = todayISO();
  const monthStart = `${today.slice(0, 8)}01`;
  const firstName = settings?.owner_name?.split(" ")[0];

  return (
    <>
      {/* Greeting */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s what&apos;s happening with your tailoring business today.</p>
        </div>
        <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <CalendarDays className="size-4" strokeWidth={1.75} />
          {formatLongDate(today)}
        </p>
      </div>

      {/* Figures */}
      <section aria-label="Shop figures" className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 md:grid-cols-3 min-[87.5rem]:grid-cols-6">
        <StatCard label="Total Customers" value={stats.total_customers} href="/customers" icon={Users} />
        <StatCard label="New this Month" value={stats.new_customers_month} href={`/customers?from=${monthStart}`} icon={CalendarPlus} />
        <StatCard label="Total Orders" value={stats.total_orders} href="/orders" icon={ShoppingBag} />
        <StatCard
          label="Open Orders"
          value={stats.pending_orders}
          href="/orders?status=open"
          icon={Package}
          hint="Pending, in progress or ready"
        />
        <StatCard label="Delivered" value={stats.completed_orders} href="/orders?status=delivered" icon={CircleCheckBig} />
        <StatCard
          label="Due in 7 days"
          value={stats.upcoming_deliveries}
          href="/orders?status=open&sort=delivery_asc"
          icon={Clock}
          alert={stats.overdue_deliveries > 0 ? `${stats.overdue_deliveries} overdue` : undefined}
        />
      </section>

      {/* Quick actions */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <Button asChild className="h-10 rounded-lg px-4 shadow-xs">
          <Link href="/customers/new">
            <UserPlus /> Add Customer
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-lg bg-card px-4 shadow-xs">
          <Link href="/customers?focus=search">
            <Search /> Find Customer
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-lg bg-card px-4 shadow-xs">
          <Link href="/measurements/new">
            <Ruler /> Add Measurements
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-lg bg-card px-4 shadow-xs">
          <Link href="/orders/new">
            <Plus /> Create Order
          </Link>
        </Button>
        {stats.outstanding_balance > 0 ? (
          <Link
            href="/orders?payment=due&sort=balance_desc"
            className="ml-auto hidden items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
          >
            Balance to collect
            <span className="num font-semibold text-foreground">{formatCurrency(stats.outstanding_balance)}</span>
            <ArrowRight className="size-3.5" />
          </Link>
        ) : null}
      </div>

      {/* Orders + deliveries */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <DashboardCard title="Recent Orders" icon={ListOrdered} href="/orders">
          {orders.length === 0 ? (
            <EmptyState
              size="lg"
              icon={FileText}
              title="No orders yet"
              description="Orders you take will appear here with their delivery dates."
              className="flex-1 py-10"
              action={
                <Button asChild className="h-9 rounded-lg px-4">
                  <Link href="/orders/new">Create first order</Link>
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader className="bg-transparent">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden md:table-cell">Garment</TableHead>
                  <TableHead>Delivery</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id} className="relative">
                    <TableCell className="num py-3 pl-5 font-semibold">
                      <Link href={`/orders/${o.id}`} className="after:absolute after:inset-0">
                        {orderCode(o.order_number)}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-44 truncate">{o.customer_name}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {garmentLabel(o.garment_type ?? "", o.custom_garment_name)}
                      {o.quantity && o.quantity > 1 ? <span className="num"> × {o.quantity}</span> : null}
                    </TableCell>
                    <TableCell className="num">{formatDate(o.delivery_date)}</TableCell>
                    <TableCell className="pr-5">
                      <OrderStatusBadge status={o.order_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DashboardCard>

        <DashboardCard title="Upcoming Deliveries" icon={CalendarCheck} href="/orders?status=open&sort=delivery_asc">
          {deliveries.length === 0 ? (
            <EmptyState
              size="lg"
              icon={CalendarClock}
              title="Nothing due this week"
              description="Open orders with a delivery date in the next 7 days will be listed here."
              className="flex-1 py-10"
            />
          ) : (
            <ul className="divide-y">
              {deliveries.map((o) => {
                const d = daysUntil(o.delivery_date ?? today);
                const [day, month] = formatDate(o.delivery_date).split(" ");
                return (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-subtle">
                      <div
                        className={cn(
                          "num flex w-11 shrink-0 flex-col items-center rounded-lg border py-1 text-center",
                          d < 0 && "border-destructive/30 bg-destructive/5 text-destructive",
                          d === 0 && "border-warning/40 bg-warning/8",
                        )}
                      >
                        <span className="text-[10px] leading-none font-medium uppercase">{month}</span>
                        <span className="text-base leading-tight font-semibold">{day}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-[13px]">
                          <span className="truncate font-medium">{o.customer_name}</span>
                          <span className="num shrink-0 text-xs text-muted-foreground">{orderCode(o.order_number)}</span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {garmentLabel(o.garment_type ?? "", o.custom_garment_name)}
                          {o.quantity && o.quantity > 1 ? ` × ${o.quantity}` : ""}
                          {" · "}
                          <span className={cn(d < 0 && "font-medium text-destructive")}>{relativeDays(o.delivery_date ?? today)}</span>
                        </p>
                      </div>
                      <OrderStatusBadge status={o.order_status} className="shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </DashboardCard>
      </div>

      {/* Customers */}
      <DashboardCard title="Recent Customers" icon={Users} href="/customers" className="mt-5">
        {customers.length === 0 ? (
          <EmptyState
            size="lg"
            icon={UserPlus}
            title="No customers yet"
            description="Register your first customer to start saving their measurements."
            className="py-10"
            action={
              <Button asChild className="h-9 rounded-lg px-4">
                <Link href="/customers/new">Add first customer</Link>
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Customer</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead className="hidden lg:table-cell">Added</TableHead>
                <TableHead className="hidden md:table-cell">Last measurement</TableHead>
                <TableHead className="hidden sm:table-cell">Orders</TableHead>
                <TableHead className="w-12 pr-5">
                  <span className="sr-only">Open</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((c) => (
                <TableRow key={c.id} className="relative">
                  <TableCell className="py-3 pl-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.full_name} />
                      <div className="min-w-0">
                        <Link
                          href={`/customers/${c.id}`}
                          className="block max-w-48 truncate font-semibold text-foreground after:absolute after:inset-0"
                        >
                          {c.full_name}
                        </Link>
                        <span className="num text-xs text-muted-foreground">{customerCode(c.customer_number)}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="num inline-flex items-center gap-2">
                      <Phone className="size-3.5 text-muted-foreground" strokeWidth={1.8} />
                      {formatPhone(c.phone)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="num inline-flex items-center gap-2">
                      <CalendarDays className="size-3.5 text-muted-foreground" strokeWidth={1.8} />
                      {formatDate(c.created_at)}
                    </span>
                  </TableCell>
                  <TableCell className="num hidden text-muted-foreground md:table-cell">
                    {c.last_measurement_at ? formatDate(c.last_measurement_at) : "—"}
                  </TableCell>
                  <TableCell className="num hidden sm:table-cell">{c.total_orders ?? 0}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <ChevronRight className="ml-auto size-4 text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DashboardCard>
    </>
  );
}
