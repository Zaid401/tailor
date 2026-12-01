import { BrandMark } from "./brand";
import { SidebarNav } from "./sidebar-nav";
import { UserMenu } from "./user-menu";

export interface ShellUser {
  name: string | null;
  email: string;
  shopName: string;
}

/** Sidebar content, shared by the fixed desktop sidebar and the mobile sheet. */
export function SidebarContent({ user, onNavigate }: { user: ShellUser; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 px-4">
        <BrandMark className="size-9 rounded-lg" />
        <div className="min-w-0">
          <p className="truncate text-[15px] leading-tight font-semibold text-foreground">{user.shopName}</p>
          <p className="text-xs leading-tight text-muted-foreground">TailorDesk</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto border-t px-3 py-4">
        <SidebarNav onNavigate={onNavigate} />
      </div>

      <div className="border-t p-2.5">
        <UserMenu name={user.name} email={user.email} shopName={user.shopName} />
      </div>
    </div>
  );
}

export function AppSidebar({ user }: { user: ShellUser }) {
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 border-r bg-sidebar lg:block">
      <SidebarContent user={user} />
    </aside>
  );
}
