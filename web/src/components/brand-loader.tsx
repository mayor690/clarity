/** Branded loading mark: the Clarity ring with a dot orbiting a breathing core. */
export function BrandLoader({ label = "Reading the chain…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-subtle" role="status" aria-live="polite">
      <svg viewBox="0 0 64 64" className="size-9" aria-hidden>
        <defs>
          <linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--accent)" /><stop offset="1" stopColor="var(--yes)" /></linearGradient>
        </defs>
        <circle cx="32" cy="32" r="24" fill="none" stroke="var(--line-strong)" strokeWidth="4" />
        <g className="orbit"><circle cx="32" cy="8" r="5" fill="url(#bl)" /></g>
        <circle cx="32" cy="32" r="8" fill="url(#bl)" className="breathe" />
      </svg>
      <span>{label}</span>
    </div>
  );
}
