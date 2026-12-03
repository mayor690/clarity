import { MarketCardSkeleton } from "@/components/market-card";
import { BrandLoader } from "@/components/brand-loader";

export default function Loading() {
  return (
    <div className="space-y-12" aria-busy>
      <BrandLoader />
      <div className="max-w-2xl space-y-4"><div className="skeleton h-7 w-56 rounded-full" /><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-2/3" /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><MarketCardSkeleton /><MarketCardSkeleton /><MarketCardSkeleton /></div>
    </div>
  );
}
