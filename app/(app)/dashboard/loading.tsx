import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <div className="flex flex-col items-center gap-4">
        <Skeleton className="h-52 w-52 rounded-full" />
        <Skeleton className="h-10 w-48" />
      </div>
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}
