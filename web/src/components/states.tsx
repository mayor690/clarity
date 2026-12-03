import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Abstract "nothing here yet" illustration: an empty pool waiting for two sides. */
function EmptyArt() {
  return (
    <svg viewBox="0 0 120 120" className="mb-5 size-28" aria-hidden fill="none">
      <circle cx="60" cy="60" r="50" stroke="var(--line-strong)" strokeDasharray="2 7" strokeWidth="1.5" className="spin-slow" />
      <circle cx="60" cy="60" r="30" stroke="var(--line-strong)" strokeWidth="1.5" />
      <circle cx="28" cy="60" r="6" fill="var(--yes)" className="breathe" />
      <circle cx="92" cy="60" r="6" fill="var(--no)" className="breathe" style={{ animationDelay: "1.2s" }} />
      <path d="M60 50v20M50 60h20" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rise flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center">
      <EmptyArt />
      <h3 className="text-xl font-semibold">{title}</h3>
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
