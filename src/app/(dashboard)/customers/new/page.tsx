import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";
import { CustomerForm } from "@/components/customers/customer-form";
import { requireUser } from "@/lib/auth";
import { param } from "@/lib/ids";

export const metadata: Metadata = { title: "Add customer" };

export default async function NewCustomerPage({ searchParams }: PageProps<"/customers/new">) {
  await requireUser();
  const sp = await searchParams;
  const phone = param(sp.phone).replace(/[^\d+\s-]/g, "").slice(0, 16);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Add customer"
        description="Register a new customer. You can take their measurements right after saving."
        back={{ href: "/customers", label: "Customers" }}
      />
      <CustomerForm mode="create" cancelHref="/customers" defaultValues={{ phone }} />
    </div>
  );
}
