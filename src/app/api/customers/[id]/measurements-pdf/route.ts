import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { latestMeasurementsForCustomer } from "@/lib/data/measurements";
import { getShopSettings } from "@/lib/data/settings";
import { isUuid } from "@/lib/ids";
import { pdfFilename, renderMeasurementPdf } from "@/lib/pdf/measurement-pdf";

/** One PDF with the latest slip of every garment for a customer. */
export async function GET(_request: Request, ctx: RouteContext<"/api/customers/[id]/measurements-pdf">) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [customer, records, shop] = await Promise.all([getCustomer(id), latestMeasurementsForCustomer(id), getShopSettings()]);
  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (records.length === 0) return NextResponse.json({ error: "No measurements" }, { status: 404 });

  const address = [customer.address, customer.city].filter(Boolean).join(", ") || null;
  const bytes = await renderMeasurementPdf(records, shop, address);

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFilename([customer.full_name, "measurements"])}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
