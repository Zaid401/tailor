import Link from "next/link";
import { ChevronDown, Plus, Ruler, ShoppingBag, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ShellUser } from "./app-sidebar";
import { GlobalSearch } from "./global-search";
import { MobileNav } from "./mobile-nav";

export function AppHeader({ user }: { user: ShellUser }) {
  return (
    <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur-sm sm:px-6">
      <MobileNav user={user} />
      <div className="flex min-w-0 flex-1 items-center">
        <GlobalSearch />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="h-9 shrink-0 rounded-lg px-3">
            <Plus />
            <span className="hidden sm:inline">New</span>
            <ChevronDown className="hidden opacity-70 sm:block" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href="/customers/new">
              <UserPlus /> Customer
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/measurements/new">
              <Ruler /> Measurement
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/orders/new">
              <ShoppingBag /> Order
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
