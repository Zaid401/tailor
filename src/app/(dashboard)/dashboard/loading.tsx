import { PageHeaderSkeleton, TableSkeleton } from "@/components/common/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <PageHeaderSkeleton actions={0} />
      <Skeleton className="h-[92px] rounded-lg" />
      <div className="mt-4 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-32" />
        ))}
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <TableSkeleton rows={5} />
          <TableSkeleton rows={5} />
        </div>
        <Skeleton className="h-96 rounded-lg" />
      </div>
    </>
  );
}
