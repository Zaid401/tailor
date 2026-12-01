import { cn } from "@/lib/utils";

export const ORDER_STATUS_META = {
  pending: { label: "Pending", dot: "bg-warning" },
  in_progress: { label: "In progress", dot: "bg-primary" },
  ready: { label: "Ready", dot: "bg-success" },
  delivered: { label: "Delivered", dot: "bg-muted-foreground/50" },
  cancelled: { label: "Cancelled", dot: "bg-destructive" },
} as const;

export const PAYMENT_STATUS_META = {
  paid: { label: "Paid", dot: "bg-success" },
  partial: { label: "Partly paid", dot: "bg-warning" },
  unpaid: { label: "Unpaid", dot: "bg-destructive" },
} as const;

function DotBadge({ dot, label, className }: { dot: string; label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5.5 items-center gap-1.5 rounded-md border bg-card px-1.5 text-xs font-medium whitespace-nowrap text-foreground",
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", dot)} aria-hidden />
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status, className }: { status: string | null; className?: string }) {
  const meta = ORDER_STATUS_META[(status ?? "pending") as keyof typeof ORDER_STATUS_META] ?? ORDER_STATUS_META.pending;
  return <DotBadge dot={meta.dot} label={meta.label} className={className} />;
}

export function PaymentStatusBadge({ status, className }: { status: string | null; className?: string }) {
  const meta = PAYMENT_STATUS_META[(status ?? "unpaid") as keyof typeof PAYMENT_STATUS_META] ?? PAYMENT_STATUS_META.unpaid;
  return <DotBadge dot={meta.dot} label={meta.label} className={className} />;
}

/** Small neutral tag, e.g. "Latest", "v3". */
export function Tag({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "warning" | "danger";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "num inline-flex h-5 items-center rounded px-1.5 text-[11px] font-medium whitespace-nowrap",
        tone === "neutral" && "bg-secondary text-muted-foreground",
        tone === "accent" && "bg-accent text-primary",
        tone === "warning" && "bg-warning/12 text-[#8a6212]",
        tone === "danger" && "bg-destructive/8 text-destructive",
        className,
      )}
    >
      {children}
    </span>
  );
}
