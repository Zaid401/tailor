import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { OrderForm } from "@/components/orders/order-form";
import { requireUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { getMeasurement, measurementsForCustomer } from "@/lib/data/measurements";
import { addDaysISO, todayISO } from "@/lib/format";
import { isGarmentType } from "@/lib/garments";
import { isUuid, param } from "@/lib/ids";

export const metadata: Metadata = { title: "Create order" };

export default async function NewOrderPage({ searchParams }: PageProps<"/orders/new">) {
  await requireUser();
  const sp = await searchParams;

  // ?measurement=<id> starts an order from a specific measurement record.
  const measurementParam = param(sp.measurement);
  const fromMeasurement = isUuid(measurementParam) ? await getMeasurement(measurementParam) : null;
  const customerId = fromMeasurement?.customer_id ?? (isUuid(param(sp.customer)) ? param(sp.customer) : null);

  const [customer, records] = await Promise.all([
    customerId ? getCustomer(customerId) : null,
    customerId ? measurementsForCustomer(customerId) : [],
  ]);
  if (customerId && !customer) notFound();

  const today = todayISO();
  const garment = fromMeasurement?.garment_type ?? param(sp.garment);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Create order"
        description="Record what the customer ordered, when it's due and what they've paid."
        back={customer ? { href: `/customers/${customer.id}`, label: customer.full_name ?? "Customer" } : { href: "/orders", label: "Orders" }}
      />
      <OrderForm
        mode="create"
        customer={
          customer
            ? { id: customer.id!, full_name: customer.full_name ?? "", phone: customer.phone ?? "", customer_number: customer.customer_number ?? 0 }
            : null
        }
        measurementOptions={records.map((r) => ({
          id: r.id!,
          garment_type: r.garment_type,
          custom_garment_name: r.custom_garment_name,
          version_number: r.version_number,
          created_at: r.created_at,
          is_latest: r.is_latest,
        }))}
        defaults={{
          customerId: customer?.id ?? "",
          garmentType: (isGarmentType(garment) ? garment : undefined) as never,
          customGarmentName: fromMeasurement?.custom_garment_name ?? "",
          measurementRecordId: fromMeasurement?.id ?? "",
          quantity: "1",
          fabricDescription: "",
          specialInstructions: "",
          orderDate: today,
          deliveryDate: addDaysISO(today, 7),
          totalAmount: "",
          orderStatus: "pending",
          advanceAmount: "",
          advanceMethod: "cash",
        }}
      />
    </div>
  );
}
