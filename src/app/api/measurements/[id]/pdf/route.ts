import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { getMeasurement } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { garmentLabel } from "@/lib/garments";
import { isUuid } from "@/lib/ids";
import { pdfFilename, renderMeasurementPdf } from "@/lib/pdf/measurement-pdf";

export async function GET(_request: Request, ctx: RouteContext<"/api/measurements/[id]/pdf">) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // RLS guarantees this only returns the signed-in owner's record.
  const record = await getMeasurement(id);
  if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [shop, customer] = await Promise.all([getShopSettings(), getCustomer(record.customer_id!)]);
  const address = [customer?.address, customer?.city].filter(Boolean).join(", ") || null;
  const bytes = await renderMeasurementPdf([record], shop, address);

  const filename = pdfFilename([
    record.customer_name,
    garmentLabel(record.garment_type ?? "", record.custom_garment_name),
    `v${record.version_number}`,
  ]);

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
