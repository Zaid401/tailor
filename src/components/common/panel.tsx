import { cn } from "@/lib/utils";

interface PanelProps extends Omit<React.ComponentProps<"section">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Remove body padding (for tables and lists that run edge to edge). */
  flush?: boolean;
  bodyClassName?: string;
}

/** The basic surface: white, hairline border, small radius. */
export function Panel({ title, description, actions, flush, className, bodyClassName, children, ...props }: PanelProps) {
  return (
    <section className={cn("overflow-hidden rounded-lg border bg-card", className)} {...props}>
      {title || actions ? (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2.5">
          <div className="min-w-0">
            {title ? <h2 className="truncate text-[13px] font-semibold text-foreground">{title}</h2> : null}
            {description ? <p className="text-xs text-muted-foreground sm:truncate">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn(!flush && "p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Label/value pairs for detail screens. */
export function DetailList({ items, className }: { items: { label: string; value: React.ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y", className)}>
      {items.map((item) => (
        <div key={item.label} className="grid grid-cols-[minmax(110px,38%)_1fr] gap-3 px-4 py-2.5 text-[13px]">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 break-words text-foreground">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
