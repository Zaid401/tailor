import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, UserPlus, Users } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FlashToast } from "@/components/common/flash-toast";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { ClearFilters, UrlDateInput, UrlSearchInput, UrlSelect } from "@/components/common/url-filters";
import { CustomerRowActions } from "@/components/customers/customer-row-actions";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { listCustomers, type CustomerSort } from "@/lib/data/customers";
import { customerCode, formatDate, formatPhone } from "@/lib/format";
import { pageParam, param } from "@/lib/ids";

export const metadata: Metadata = { title: "Customers" };

const SORTS: { value: CustomerSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "recent_visit", label: "Recent visit" },
  { value: "name", label: "Name A–Z" },
];

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  await requireUser();
  const sp = await searchParams;
  const q = param(sp.q);
  const from = param(sp.from);
  const to = param(sp.to);
  const sortParam = param(sp.sort);
  const sort = (SORTS.some((s) => s.value === sortParam) ? sortParam : "newest") as CustomerSort;
  const page = pageParam(sp.page);

  const result = await listCustomers({ q, from, to, sort, page });
  const filtered = Boolean(q || from || to);

  return (
    <>
      <FlashToast message={param(sp.deleted) ? "Customer deleted" : null} />
      <PageHeader
        title="Customers"
        description={
          filtered
            ? `${result.total.toLocaleString("en-IN")} matching customer${result.total === 1 ? "" : "s"}`
            : `${result.total.toLocaleString("en-IN")} customer${result.total === 1 ? "" : "s"} in your register`
        }
        actions={
          <Button asChild>
            <Link href="/customers/new">
              <UserPlus /> Add customer
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <UrlSearchInput
          placeholder="Search mobile number, name or C-0012"
          className="lg:max-w-sm"
          autoFocus={param(sp.focus) === "search"}
        />
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <UrlDateInput name="from" label="Added from" />
          <UrlDateInput name="to" label="to" />
          <UrlSelect name="sort" placeholder="Sort" options={SORTS} defaultValue="newest" />
          <ClearFilters names={["q", "from", "to", "sort"]} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {result.rows.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title="No customers match your search"
              description={
                q && /^[\d\s+-]+$/.test(q)
                  ? "No customer is registered with this mobile number."
                  : "Try a different name, mobile number or date range."
              }
              action={
                <Button asChild variant="outline">
                  <Link href={`/customers/new${q && /^[\d\s+-]+$/.test(q) ? `?phone=${encodeURIComponent(q)}` : ""}`}>
                    <UserPlus /> Register new customer
                  </Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Users}
              title="Your customer register is empty"
              description="Add your first customer to start saving measurements and taking orders."
              action={
                <Button asChild>
                  <Link href="/customers/new">
                    <UserPlus /> Add customer
                  </Link>
                </Button>
              }
            />
          )
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-20">ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead className="hidden xl:table-cell">Address</TableHead>
                  <TableHead className="hidden md:table-cell">Added</TableHead>
                  <TableHead className="hidden lg:table-cell">Last visit</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Orders</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((c) => (
                  <TableRow key={c.id} className="relative">
                    <TableCell className="num text-muted-foreground">{customerCode(c.customer_number)}</TableCell>
                    <TableCell className="max-w-56">
                      <Link href={`/customers/${c.id}`} className="block truncate font-medium after:absolute after:inset-0">
                        {c.full_name}
                      </Link>
                    </TableCell>
                    <TableCell className="num">
                      {formatPhone(c.phone)}
                      {c.alternate_phone ? (
                        <span className="block text-[11px] text-muted-foreground">Alt {formatPhone(c.alternate_phone)}</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="hidden max-w-64 truncate text-muted-foreground xl:table-cell">
                      {[c.address, c.city].filter(Boolean).join(", ") || "—"}
                    </TableCell>
                    <TableCell className="num hidden text-muted-foreground md:table-cell">{formatDate(c.created_at)}</TableCell>
                    <TableCell className="num hidden text-muted-foreground lg:table-cell">{formatDate(c.last_visit_at)}</TableCell>
                    <TableCell className="num hidden text-right sm:table-cell">{c.total_orders ?? 0}</TableCell>
                    <TableCell>
                      <CustomerRowActions id={c.id!} name={c.full_name ?? ""} orderCount={c.total_orders ?? 0} measurementCount={c.measurement_count ?? 0} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              basePath="/customers"
              searchParams={sp}
              noun="customers"
            />
          </>
        )}
      </div>
    </>
  );
}
