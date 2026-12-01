import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";
import { SettingsForm } from "@/components/settings/settings-form";
import { requireUser } from "@/lib/auth";
import { getShopSettings } from "@/lib/data/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const settings = await getShopSettings();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" description="Shop details printed on measurement slips, and your preferences." />
      <SettingsForm
        email={user.email ?? ""}
        logoUrl={settings?.logo_url ?? null}
        defaults={{
          shopName: settings?.shop_name ?? "",
          ownerName: settings?.owner_name ?? "",
          phone: settings?.phone ?? "",
          address: settings?.address ?? "",
          defaultUnit: settings?.default_measurement_unit === "cm" ? "cm" : "in",
        }}
      />
    </div>
  );
}
