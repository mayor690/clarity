import { ExternalLink } from "lucide-react";
import { CHAIN_ID, gnowebSourceUrl, REALM_PATH } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line pb-28 pt-10 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-subtle sm:px-6 md:flex-row md:items-center md:justify-between">
        <p><span className="font-[family-name:var(--font-display)] font-semibold text-ink">Clarity</span> · Prediction markets, made clear · Built on Gno.land · <span className="font-mono text-xs">{CHAIN_ID}</span> testnet</p>
        <a href={gnowebSourceUrl()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-ink">
          Don’t trust, verify: read the source <ExternalLink className="size-3.5" aria-hidden />
          <span className="sr-only">({REALM_PATH})</span>
        </a>
      </div>
    </footer>
  );
}
