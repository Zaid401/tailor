import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar, type ShellUser } from "@/components/layout/app-sidebar";
import { requireUser } from "@/lib/auth";
import { getShopSettings } from "@/lib/data/settings";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  // Second line of defence after the proxy: never render app chrome without a verified user.
  const user = await requireUser();
  const settings = await getShopSettings();

  const shellUser: ShellUser = {
    name: settings?.owner_name ?? (user.user_metadata?.full_name as string | undefined) ?? null,
    email: user.email ?? "",
    shopName: settings?.shop_name ?? "My Tailoring Shop",
  };

  return (
    <div className="min-h-screen">
      <AppSidebar user={shellUser} />
      <div className="flex min-h-screen flex-col lg:pl-60">
        <AppHeader user={shellUser} />
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
