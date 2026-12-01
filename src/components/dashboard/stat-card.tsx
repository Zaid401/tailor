import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  hint?: string;
  /** Small red note under the value, e.g. "2 overdue". */
  alert?: string;
}

/** Dashboard figure: tinted icon tile, label and a large number. */
export function StatCard({ label, value, href, icon: Icon, hint, alert }: StatCardProps) {
  return (
    <Link
      href={href}
      title={hint}
      className="group flex items-center gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-4 shadow-[0_1px_2px_rgba(32,37,34,0.04)] transition-[border-color,box-shadow] hover:border-primary/25 hover:shadow-[0_2px_8px_rgba(32,37,34,0.06)] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-[18px]" strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] text-muted-foreground group-hover:text-foreground">{label}</span>
        <span className="num block text-2xl leading-tight font-semibold tracking-tight text-foreground">
          {value.toLocaleString("en-IN")}
        </span>
        {alert ? <span className="block text-[11px] font-medium text-destructive">{alert}</span> : null}
      </span>
    </Link>
  );
}
