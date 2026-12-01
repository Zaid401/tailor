import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
  /** Larger icon tile and title, for spacious cards (dashboard). */
  size?: "default" | "lg";
}

export function EmptyState({ icon: Icon, title, description, action, className, compact, size = "default" }: EmptyStateProps) {
  const lg = size === "lg";
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 text-center", compact ? "py-8" : "py-14", className)}>
      {Icon ? (
        <div
          className={cn(
            "mb-3 flex items-center justify-center text-muted-foreground",
            lg ? "size-12 rounded-xl bg-muted" : "size-9 rounded-md border bg-subtle",
          )}
        >
          <Icon className={lg ? "size-5.5" : "size-4"} strokeWidth={1.6} />
        </div>
      ) : null}
      <p className={cn("text-foreground", lg ? "text-[15px] font-semibold" : "text-sm font-medium")}>{title}</p>
      {description ? <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
