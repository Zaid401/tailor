import { Skeleton } from "@/components/ui/skeleton";

export function PageHeaderSkeleton({ actions = 1 }: { actions?: number }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: actions }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28" />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 8, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex h-9 items-center gap-6 border-b bg-subtle px-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-16" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex h-12 items-center gap-6 border-b px-4 last:border-0">
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton key={c} className={c === 0 ? "h-3.5 w-36" : "h-3 w-20"} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ToolbarSkeleton() {
  return (
    <div className="mb-3 flex gap-2">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-8 w-36" />
    </div>
  );
}

export function ListPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <ToolbarSkeleton />
      <TableSkeleton />
    </>
  );
}

export function DetailPageSkeleton() {
  return (
    <>
      <PageHeaderSkeleton actions={2} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-48 rounded-lg" />
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </>
  );
}
