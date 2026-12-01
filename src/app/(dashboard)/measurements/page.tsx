import type { Metadata } from "next";
import Link from "next/link";
import { Ruler, SearchX } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Tag } from "@/components/common/status-badge";
import { ClearFilters, UrlSearchInput, UrlSelect } from "@/components/common/url-filters";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { listMeasurements } from "@/lib/data/measurements";
import { formatDate, formatPhone } from "@/lib/format";
import { GARMENT_OPTIONS, garmentLabel, isGarmentType, parseMeasurementEntries } from "@/lib/garments";
import { pageParam, param } from "@/lib/ids";

export const metadata: Metadata = { title: "Measurements" };

export default async function MeasurementsPage({ searchParams }: PageProps<"/measurements">) {
  await requireUser();
  const sp = await searchParams;
  const q = param(sp.q);
  const garment = isGarmentType(param(sp.garment)) ? param(sp.garment) : "";
  const scope = param(sp.scope) === "all" ? "all" : "latest";
  const page = pageParam(sp.page);

  const result = await listMeasurements({ q, garment, scope, page });
  const filtered = Boolean(q || garment);

  return (
    <>
      <PageHeader
        title="Measurements"
        description={
          scope === "latest"
            ? "The latest measurement of each garment for every customer."
            : "Every measurement version ever recorded, newest first."
        }
        actions={
          <Button asChild>
            <Link href="/measurements/new">
              <Ruler /> Add measurements
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <UrlSearchInput placeholder="Search customer mobile or name" className="lg:max-w-sm" />
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <UrlSelect name="garment" placeholder="Garment" allLabel="All garments" options={GARMENT_OPTIONS} />
          <UrlSelect
            name="scope"
            placeholder="Versions"
            defaultValue="latest"
            options={[
              { value: "latest", label: "Latest versions" },
              { value: "all", label: "All versions" },
            ]}
          />
          <ClearFilters names={["q", "garment", "scope"]} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {result.rows.length === 0 ? (
          filtered ? (
            <EmptyState icon={SearchX} title="No measurements match" description="Try another name, mobile number or garment." />
          ) : (
            <EmptyState
              icon={Ruler}
              title="No measurements recorded yet"
              description="Measurements you take are stored per customer and garment, with every version kept."
              action={
                <Button asChild>
                  <Link href="/measurements/new">
                    <Ruler /> Add measurements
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
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden sm:table-cell">Mobile</TableHead>
                  <TableHead>Garment</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead className="hidden md:table-cell">Measured</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Values</TableHead>
                  <TableHead className="hidden xl:table-cell">Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((m) => (
                  <TableRow key={m.id} className="relative">
                    <TableCell className="max-w-48">
                      <Link href={`/measurements/${m.id}`} className="block truncate font-medium after:absolute after:inset-0">
                        {m.customer_name}
                      </Link>
                    </TableCell>
                    <TableCell className="num hidden sm:table-cell">{formatPhone(m.customer_phone)}</TableCell>
                    <TableCell>{garmentLabel(m.garment_type ?? "", m.custom_garment_name)}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        <Tag tone={m.is_latest ? "accent" : "neutral"}>v{m.version_number}</Tag>
                        {m.is_latest && (m.version_count ?? 0) > 1 ? (
                          <span className="num text-[11px] text-muted-foreground">of {m.version_count}</span>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="num hidden text-muted-foreground md:table-cell">{formatDate(m.created_at)}</TableCell>
                    <TableCell className="num hidden text-right text-muted-foreground lg:table-cell">
                      {parseMeasurementEntries(m.measurements).length}
                    </TableCell>
                    <TableCell className="hidden max-w-60 truncate text-muted-foreground xl:table-cell">{m.notes || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              basePath="/measurements"
              searchParams={sp}
              noun="records"
            />
          </>
        )}
      </div>
    </>
  );
}
