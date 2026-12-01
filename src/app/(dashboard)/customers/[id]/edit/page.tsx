import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { Panel } from "@/components/common/panel";
import { CustomerForm } from "@/components/customers/customer-form";
import { DeleteCustomerButton } from "@/components/customers/delete-customer-button";
import { requireUser } from "@/lib/auth";
import { getCustomer } from "@/lib/data/customers";
import { customerCode } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export const metadata: Metadata = { title: "Edit customer" };

export default async function EditCustomerPage({ params }: PageProps<"/customers/[id]/edit">) {
  await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const customer = await getCustomer(id);
  if (!customer) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Edit customer"
        description={`${customer.full_name} · ${customerCode(customer.customer_number)}`}
        back={{ href: `/customers/${id}`, label: customer.full_name ?? "Customer" }}
      />
      <CustomerForm
        mode="edit"
        customerId={id}
        cancelHref={`/customers/${id}`}
        defaultValues={{
          fullName: customer.full_name ?? "",
          phone: customer.phone ?? "",
          alternatePhone: customer.alternate_phone ?? "",
          address: customer.address ?? "",
          city: customer.city ?? "",
          notes: customer.notes ?? "",
        }}
      />

      <Panel title="Delete customer" className="mt-8 border-destructive/25">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted-foreground">
            Removes this customer together with their measurement history and orders. This cannot be undone.
          </p>
          <DeleteCustomerButton
            customerId={id}
            name={customer.full_name ?? ""}
            measurementCount={customer.measurement_count ?? 0}
            orderCount={customer.total_orders ?? 0}
          />
        </div>
      </Panel>
    </div>
  );
}
