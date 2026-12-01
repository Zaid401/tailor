import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  icon: LucideIcon;
  /** "View all" target; omit to hide the link. */
  href?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

/** Dashboard section card with an icon heading and a "View all" link. */
export function DashboardCard({ title, icon: Icon, href, description, className, children }: DashboardCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(32,37,34,0.04)]",
        className,
      )}
    >
      <header className="flex items-center gap-3 border-b px-5 py-3.5">
        <Icon className="size-[18px] shrink-0 text-foreground" strokeWidth={1.8} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold text-foreground">{title}</h2>
          {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {href ? (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[13px] font-medium text-primary transition-colors hover:bg-accent"
          >
            View all <ArrowRight className="size-3.5" />
          </Link>
        ) : null}
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}
