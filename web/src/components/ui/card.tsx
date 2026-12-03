import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("hairline-top rounded-2xl border border-line bg-surface shadow-card", className)} {...props} />;
}
