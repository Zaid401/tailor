import type { MeasurementRecordLite } from "@/components/measurements/measurement-form";
import type { MeasurementOverview } from "@/lib/data/types";
import { isGarmentType, parseMeasurementEntries, type MeasurementUnit } from "@/lib/garments";

/** Shape a database row for the client-side measurement form. */
export function toRecordLite(r: MeasurementOverview): MeasurementRecordLite | null {
  if (!r.id || !isGarmentType(r.garment_type)) return null;
  return {
    id: r.id,
    garment_type: r.garment_type,
    custom_garment_name: r.custom_garment_name,
    garment_key: r.garment_key ?? "",
    version_number: r.version_number ?? 1,
    created_at: r.created_at ?? "",
    measurement_unit: (r.measurement_unit === "cm" ? "cm" : "in") as MeasurementUnit,
    entries: parseMeasurementEntries(r.measurements),
    notes: r.notes,
    is_latest: Boolean(r.is_latest),
  };
}

export function toRecordLites(rows: MeasurementOverview[]): MeasurementRecordLite[] {
  return rows.map(toRecordLite).filter((r): r is MeasurementRecordLite => r !== null);
}
