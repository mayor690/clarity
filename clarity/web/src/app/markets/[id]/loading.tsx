import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-5 w-28" />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="space-y-4 p-8"><Skeleton className="h-6 w-32 rounded-full" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-16 w-full" /><Skeleton className="mt-6 h-10 w-full" /><Skeleton className="h-4 w-full rounded-full" /></Card>
        <Card className="space-y-4 p-6"><Skeleton className="h-6 w-24" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></Card>
      </div>
    </div>
  );
}
