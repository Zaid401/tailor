import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { OrderForm } from "@/components/orders/order-form";
import { requireUser } from "@/lib/auth";
import { measurementsForCustomer } from "@/lib/data/measurements";
import { getOrder } from "@/lib/data/orders";
import { orderCode } from "@/lib/format";
import { isGarmentType } from "@/lib/garments";
import { isUuid } from "@/lib/ids";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations/order";

export const metadata: Metadata = { title: "Edit order" };

export default async function EditOrderPage({ params }: PageProps<"/orders/[id]/edit">) {
  await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const order = await getOrder(id);
  if (!order) notFound();
  const records = await measurementsForCustomer(order.customer_id!);

  const status = (ORDER_STATUSES as readonly string[]).includes(order.order_status ?? "")
    ? (order.order_status as OrderStatus)
    : "pending";

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Edit order ${orderCode(order.order_number)}`}
        description={order.customer_name}
        back={{ href: `/orders/${id}`, label: `Order ${orderCode(order.order_number)}` }}
      />
      <OrderForm
        mode="edit"
        orderId={id}
        paidAmount={Number(order.paid_amount ?? 0)}
        customer={{
          id: order.customer_id!,
          full_name: order.customer_name ?? "",
          phone: order.customer_phone ?? "",
          customer_number: order.customer_number ?? 0,
        }}
        measurementOptions={records.map((r) => ({
          id: r.id!,
          garment_type: r.garment_type,
          custom_garment_name: r.custom_garment_name,
          version_number: r.version_number,
          created_at: r.created_at,
          is_latest: r.is_latest,
        }))}
        defaults={{
          customerId: order.customer_id!,
          garmentType: (isGarmentType(order.garment_type) ? order.garment_type : "shirt"),
          customGarmentName: order.custom_garment_name ?? "",
          measurementRecordId: order.measurement_record_id ?? "",
          quantity: String(order.quantity ?? 1),
          fabricDescription: order.fabric_description ?? "",
          specialInstructions: order.special_instructions ?? "",
          orderDate: order.order_date ?? "",
          deliveryDate: order.delivery_date ?? "",
          totalAmount: String(Number(order.total_amount ?? 0)),
          orderStatus: status,
          advanceAmount: "",
          advanceMethod: "cash",
        }}
      />
    </div>
  );
}
