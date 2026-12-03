/**
 * Living background: drifting aurora light, flowing probability waves and rising "tick" dots.
 * Pure CSS, decorative only (aria-hidden), and frozen automatically under prefers-reduced-motion.
 */
const DOTS = [
  { x: 6, d: 0, t: 26, s: 4, c: "yes" }, { x: 14, d: 9, t: 32, s: 3, c: "no" }, { x: 23, d: 3, t: 28, s: 5, c: "accent" },
  { x: 31, d: 14, t: 34, s: 3, c: "yes" }, { x: 40, d: 6, t: 30, s: 4, c: "no" }, { x: 48, d: 18, t: 27, s: 3, c: "accent" },
  { x: 57, d: 2, t: 33, s: 5, c: "yes" }, { x: 66, d: 11, t: 29, s: 3, c: "no" }, { x: 74, d: 5, t: 35, s: 4, c: "accent" },
  { x: 82, d: 16, t: 28, s: 3, c: "yes" }, { x: 90, d: 8, t: 31, s: 4, c: "no" }, { x: 96, d: 20, t: 26, s: 3, c: "accent" },
] as const;

export function AmbientBg() {
  return (
    <div aria-hidden className="ambient pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora aurora-a" />
      <div className="aurora aurora-b" />
      <div className="aurora aurora-c" />

      <svg className="absolute inset-x-0 top-[12vh] h-[46vh] w-full" viewBox="0 0 1200 400" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="wave-g" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--accent)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--yes)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="wave wave-1" d="M0 250 C 120 150, 220 330, 340 220 S 560 90, 680 200 S 900 320, 1020 170 S 1140 120, 1200 160" stroke="url(#wave-g)" strokeWidth="1.6" />
        <path className="wave wave-2" d="M0 300 C 140 230, 260 340, 380 270 S 600 170, 720 260 S 940 360, 1060 240 S 1160 200, 1200 230" stroke="url(#wave-g)" strokeWidth="1.2" />
        <path className="wave wave-3" d="M0 200 C 100 120, 240 260, 360 170 S 560 60, 700 150 S 920 260, 1040 120 S 1150 80, 1200 110" stroke="url(#wave-g)" strokeWidth="1" />
      </svg>

      {DOTS.map((d, i) => (
        <span
          key={i}
          className="tick-dot"
          style={{ left: `${d.x}%`, width: d.s, height: d.s, background: `var(--${d.c})`, color: `var(--${d.c})`, animationDelay: `-${d.d}s`, animationDuration: `${d.t}s` }}
        />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-canvas to-transparent" />
    </div>
  );
}
