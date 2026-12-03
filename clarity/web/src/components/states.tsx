import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rise flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-elevated text-subtle"><Inbox className="size-6" aria-hidden /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-subtle">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Couldn’t load this", body, retryHref, onRetry }: { title?: string; body: string; retryHref?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rise flex flex-col items-center rounded-2xl border border-no/30 bg-no/5 px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-no/10 text-no"><AlertTriangle className="size-6" aria-hidden /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-subtle">{body}</p>
      <div className="mt-6">
        {retryHref ? <Button asChild variant="secondary"><Link href={retryHref}>Try again</Link></Button>
          : onRetry ? <Button variant="secondary" onClick={onRetry}>Try again</Button> : null}
      </div>
    </div>
  );
}
