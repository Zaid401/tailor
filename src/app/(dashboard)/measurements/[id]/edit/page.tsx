import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { MeasurementForm } from "@/components/measurements/measurement-form";
import { requireUser } from "@/lib/auth";
import { getMeasurement } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { garmentLabel } from "@/lib/garments";
import { isUuid } from "@/lib/ids";
import { toRecordLite } from "@/lib/measurement-lite";

export const metadata: Metadata = { title: "Correct measurements" };

export default async function EditMeasurementPage({ params }: PageProps<"/measurements/[id]/edit">) {
  await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [row, settings] = await Promise.all([getMeasurement(id), getShopSettings()]);
  const record = row ? toRecordLite(row) : null;
  if (!row || !record) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={`Correct ${garmentLabel(record.garment_type, record.custom_garment_name)} v${record.version_number}`}
        description={`${row.customer_name} · Use this to fix a mistake in this record. Previous values are kept in its change log.`}
        back={{ href: `/measurements/${id}`, label: "Measurement record" }}
      />
      <MeasurementForm
        mode="edit"
        customer={{ id: row.customer_id!, full_name: row.customer_name ?? "", phone: row.customer_phone ?? "", customer_number: row.customer_number ?? 0 }}
        records={[]}
        defaultUnit={settings?.default_measurement_unit === "cm" ? "cm" : "in"}
        record={record}
      />
    </div>
  );
}
