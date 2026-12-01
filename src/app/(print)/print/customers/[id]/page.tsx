import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MeasurementSlip } from "@/components/measurements/measurement-slip";
import { PrintToolbar } from "@/components/measurements/print-toolbar";
import { Button } from "@/components/ui/button";
import { getCustomer } from "@/lib/data/customers";
import { latestMeasurementsForCustomer } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { isUuid } from "@/lib/ids";

export const metadata: Metadata = { title: "Customer measurements" };

/** Prints the latest version of every garment for one customer, one slip per page. */
export default async function PrintCustomerMeasurementsPage({ params }: PageProps<"/print/customers/[id]">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [customer, records, shop] = await Promise.all([getCustomer(id), latestMeasurementsForCustomer(id), getShopSettings()]);
  if (!customer) notFound();
  const address = [customer.address, customer.city].filter(Boolean).join(", ") || null;

  return (
    <>
      <PrintToolbar
        backHref={`/customers/${id}`}
        backLabel="Back"
        pdfHref={records.length ? `/api/customers/${id}/measurements-pdf` : undefined}
        title={`${customer.full_name} · latest measurements (${records.length})`}
      />
      <div className="space-y-8 px-4 py-8 print:space-y-0 print:p-0">
        {records.length === 0 ? (
          <div className="mx-auto max-w-md rounded-lg border bg-card px-6 py-12 text-center">
            <p className="text-sm font-medium">No measurements to print</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{customer.full_name} has no measurement records yet.</p>
            <Button asChild className="mt-4">
              <Link href={`/measurements/new?customer=${id}`}>Add measurements</Link>
            </Button>
          </div>
        ) : (
          records.map((r, i) => (
            <MeasurementSlip
              key={r.id}
              record={r}
              shop={shop}
              customerAddress={address}
              className={i < records.length - 1 ? "print-page-break" : undefined}
            />
          ))
        )}
      </div>
    </>
  );
}
