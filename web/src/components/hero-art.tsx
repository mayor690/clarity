/** Decorative hero graphic: two sides orbiting one shared pool. Purely abstract, carries no data. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden fill="none">
      <defs>
        <radialGradient id="ha-core" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ha-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--yes)" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="200" r="150" fill="url(#ha-core)" className="breathe" />
      <g className="spin-slow">
        <circle cx="200" cy="200" r="170" stroke="var(--line-strong)" strokeDasharray="2 10" strokeWidth="1.5" />
        <circle cx="200" cy="30" r="9" fill="var(--yes)" />
        <circle cx="200" cy="30" r="9" fill="var(--yes)" className="ping-soft" />
      </g>
      <g className="spin-rev">
        <circle cx="200" cy="200" r="120" stroke="var(--line-strong)" strokeDasharray="1 7" strokeWidth="1.5" />
        <circle cx="200" cy="320" r="8" fill="var(--no)" />
        <circle cx="200" cy="320" r="8" fill="var(--no)" className="ping-soft" />
      </g>
      <circle cx="200" cy="200" r="72" stroke="url(#ha-ring)" strokeWidth="5" />
      <circle cx="200" cy="200" r="24" fill="url(#ha-ring)" className="float" />
      <circle cx="200" cy="200" r="24" fill="none" stroke="var(--canvas)" strokeOpacity="0.35" strokeWidth="2" transform="translate(0 0)" />
    </svg>
  );
}
