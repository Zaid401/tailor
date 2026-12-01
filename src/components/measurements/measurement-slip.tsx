/* eslint-disable @next/next/no-img-element -- logo comes from Supabase Storage at runtime */
import type { MeasurementOverview, ShopSettings } from "@/lib/data/types";
import { customerCode, formatDate, formatLongDate, formatPhone, todayISO } from "@/lib/format";
import { formatMeasurement, garmentLabel, parseMeasurementEntries, UNIT_LABELS, type MeasurementUnit } from "@/lib/garments";
import { cn } from "@/lib/utils";

interface MeasurementSlipProps {
  record: MeasurementOverview;
  shop: ShopSettings | null;
  customerAddress?: string | null;
  className?: string;
}

/** A4 measurement slip, laid out like a page from a tailor's measurement register. */
export function MeasurementSlip({ record, shop, customerAddress, className }: MeasurementSlipProps) {
  const entries = parseMeasurementEntries(record.measurements);
  const unit = (record.measurement_unit ?? "in") as MeasurementUnit;
  const half = Math.ceil(entries.length / 2);
  const columns = [entries.slice(0, half), entries.slice(half)];
  const garment = garmentLabel(record.garment_type ?? "", record.custom_garment_name);

  return (
    <article
      className={cn(
        "print-sheet mx-auto w-full max-w-[794px] bg-white px-12 py-11 text-[#202522] shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-black/5",
        className,
      )}
    >
      {/* Shop letterhead */}
      <header className="flex items-start justify-between gap-6 border-b-2 border-[#202522] pb-5">
        <div className="flex items-start gap-4">
          {shop?.logo_url ? <img src={shop.logo_url} alt="" className="h-14 w-14 rounded object-contain" /> : null}
          <div>
            <h1 className="text-[22px] leading-tight font-semibold tracking-tight">{shop?.shop_name ?? "Tailoring Shop"}</h1>
            {shop?.address ? <p className="mt-1 max-w-sm text-[12px] leading-snug whitespace-pre-line text-[#4a514c]">{shop.address}</p> : null}
            {shop?.phone ? <p className="num mt-0.5 text-[12px] text-[#4a514c]">Phone: {shop.phone}</p> : null}
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#315c49] uppercase">Measurement Slip</p>
          <p className="num mt-1 text-[12px] text-[#4a514c]">
            Ref. {customerCode(record.customer_number)}/{(record.garment_type ?? "").slice(0, 2).toUpperCase()}-V{record.version_number}
          </p>
        </div>
      </header>

      {/* Customer & garment */}
      <section className="grid grid-cols-2 gap-x-10 border-b py-4 text-[13px]">
        <dl className="space-y-1.5">
          <SlipRow label="Customer" value={<span className="font-semibold">{record.customer_name}</span>} />
          <SlipRow label="Mobile" value={<span className="num">{formatPhone(record.customer_phone)}</span>} />
          <SlipRow label="Customer ID" value={<span className="num">{customerCode(record.customer_number)}</span>} />
          {customerAddress ? <SlipRow label="Address" value={customerAddress} /> : null}
        </dl>
        <dl className="space-y-1.5">
          <SlipRow label="Garment" value={<span className="font-semibold">{garment}</span>} />
          <SlipRow label="Measured on" value={<span className="num">{formatLongDate(record.created_at)}</span>} />
          <SlipRow label="Version" value={<span className="num">{record.version_number}{record.is_latest ? " (latest)" : ""}</span>} />
          <SlipRow label="Unit" value={UNIT_LABELS[unit]?.long ?? unit} />
        </dl>
      </section>

      {/* Measurements — ruled register columns */}
      <section className="py-5">
        <h2 className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#4a514c] uppercase">Measurements</h2>
        {entries.length === 0 ? (
          <p className="text-[13px] text-[#4a514c]">No values recorded.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-8">
            {columns.map((col, ci) => (
              <table key={ci} className="w-full border-collapse self-start text-[13px]">
                <tbody>
                  {col.map((e, i) => (
                    <tr key={e.key} className="border-b border-[#d9dcd8]">
                      <td className="num w-7 py-2 pr-2 align-baseline text-[11px] text-[#8a918c]">{ci * half + i + 1}.</td>
                      <td className="py-2 pr-3 align-baseline">{e.label}</td>
                      <td className="num py-2 text-right align-baseline">
                        <span className="text-[15px] font-semibold">{formatMeasurement(e.value)}</span>
                        <span className="ml-1 text-[11px] text-[#8a918c]">{UNIT_LABELS[unit]?.short}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
        )}
      </section>

      {/* Notes */}
      <section className="print-avoid-break">
        <h2 className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#4a514c] uppercase">Tailoring notes</h2>
        <div className="min-h-20 rounded border border-[#d9dcd8] px-3 py-2.5 text-[13px] leading-relaxed whitespace-pre-line">
          {record.notes || <span className="text-[#8a918c]">—</span>}
        </div>
      </section>

      <footer className="print-avoid-break mt-10 flex items-end justify-between gap-6 text-[11px] text-[#8a918c]">
        <p className="num">Printed {formatDate(todayISO())} · TailorDesk</p>
        <div className="w-48 border-t border-[#202522] pt-1.5 text-center text-[#4a514c]">Measured by</div>
      </footer>
    </article>
  );
}

function SlipRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-2">
      <dt className="text-[#8a918c]">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}
