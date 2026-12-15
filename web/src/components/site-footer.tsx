import { ExternalLink } from "lucide-react";
import { CHAIN_ID, gnowebSourceUrl, NETWORK_LABEL, REALM_PATH } from "@/lib/config";
import { TourLink } from "@/components/tour";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line pb-28 pt-10 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-subtle sm:px-6 md:flex-row md:items-center md:justify-between">
        <p><span className="font-[family-name:var(--font-display)] font-semibold text-ink">Clarity</span> · Prediction markets, made clear · Built on Gno.land · {NETWORK_LABEL} <span className="font-mono text-xs">({CHAIN_ID})</span></p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1"><TourLink />
        <a href={gnowebSourceUrl()} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 transition hover:text-ink sm:min-h-0">
          Don’t trust, verify: read the source <ExternalLink className="size-3.5" aria-hidden />
          <span className="sr-only">({REALM_PATH})</span>
        </a></div>
      </div>
    </footer>
  );
}
