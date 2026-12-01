import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MeasurementSlip } from "@/components/measurements/measurement-slip";
import { PrintToolbar } from "@/components/measurements/print-toolbar";
import { getCustomer } from "@/lib/data/customers";
import { getMeasurement } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { garmentLabel } from "@/lib/garments";
import { isUuid } from "@/lib/ids";

export const metadata: Metadata = { title: "Measurement slip" };

export default async function PrintMeasurementPage({ params }: PageProps<"/print/measurements/[id]">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const record = await getMeasurement(id);
  if (!record) notFound();
  const [shop, customer] = await Promise.all([getShopSettings(), getCustomer(record.customer_id!)]);
  const address = [customer?.address, customer?.city].filter(Boolean).join(", ");

  return (
    <>
      <PrintToolbar
        backHref={`/measurements/${id}`}
        backLabel="Back"
        pdfHref={`/api/measurements/${id}/pdf`}
        title={`${record.customer_name} · ${garmentLabel(record.garment_type ?? "", record.custom_garment_name)} v${record.version_number}`}
      />
      <div className="px-4 py-8 print:p-0">
        <MeasurementSlip record={record} shop={shop} customerAddress={address || null} />
      </div>
    </>
  );
}
