import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="rise mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <p className="text-6xl font-semibold tracking-tight text-faint">404</p>
      <h1 className="mt-4 text-2xl font-semibold">We couldn’t find that page</h1>
      <p className="mt-2 text-subtle">The market may not exist yet, or the link is wrong.</p>
      <Button asChild className="mt-8"><Link href="/">Browse markets</Link></Button>
    </div>
  );
}
