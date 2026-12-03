"use client";

import { ErrorState } from "@/components/states";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="Something went wrong" body={error.message || "An unexpected error occurred."} onRetry={reset} />;
}
