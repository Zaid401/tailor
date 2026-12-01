import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { MeasurementForm } from "@/components/measurements/measurement-form";
import { requireUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { getMeasurement, measurementsForCustomer } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { garmentLabel, isGarmentType } from "@/lib/garments";
import { isUuid, param } from "@/lib/ids";
import { toRecordLite, toRecordLites } from "@/lib/measurement-lite";

export const metadata: Metadata = { title: "Add measurements" };

export default async function NewMeasurementPage({ searchParams }: PageProps<"/measurements/new">) {
  await requireUser();
  const sp = await searchParams;
  const fromId = param(sp.from);
  const garmentParam = param(sp.garment);

  // "Copy previous measurements": start from an existing record (it is never modified).
  const source = isUuid(fromId) ? await getMeasurement(fromId) : null;
  if (fromId && !source) notFound();

  const customerId = source?.customer_id ?? (isUuid(param(sp.customer)) ? param(sp.customer) : null);
  const [customer, records, settings] = await Promise.all([
    customerId ? getCustomer(customerId) : null,
    customerId ? measurementsForCustomer(customerId) : [],
    getShopSettings(),
  ]);
  if (customerId && !customer) notFound();

  const copyFrom = source ? (toRecordLite(source) ?? undefined) : undefined;
  const picked = customer
    ? { id: customer.id!, full_name: customer.full_name ?? "", phone: customer.phone ?? "", customer_number: customer.customer_number ?? 0 }
    : null;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={copyFrom ? `New ${garmentLabel(copyFrom.garment_type, copyFrom.custom_garment_name)} version` : "Add measurements"}
        description={
          customer
            ? `For ${customer.full_name}. Every save creates a new version — older measurements are never overwritten.`
            : "Pick the customer, choose the garment and enter what you measured."
        }
        back={customer ? { href: `/customers/${customer.id}`, label: customer.full_name ?? "Customer" } : { href: "/measurements", label: "Measurements" }}
      />
      <MeasurementForm
        key={customer?.id ?? "none"}
        mode="create"
        customer={picked}
        records={toRecordLites(records)}
        defaultUnit={settings?.default_measurement_unit === "cm" ? "cm" : "in"}
        initialGarment={isGarmentType(garmentParam) ? garmentParam : undefined}
        initialCustomName={param(sp.name)}
        copyFrom={copyFrom}
      />
    </div>
  );
}
