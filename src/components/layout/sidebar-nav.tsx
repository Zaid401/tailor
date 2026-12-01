"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { NAV_ITEMS, isActive } from "./nav-items";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors",
              active
                ? "bg-accent font-medium text-primary"
                : "text-foreground/75 hover:bg-sidebar-accent/70 hover:text-foreground",
            )}
          >
            <Icon
              className={cn("size-[18px] shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")}
              strokeWidth={active ? 2 : 1.75}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
