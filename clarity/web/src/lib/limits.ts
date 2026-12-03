// Mirrors the constants in gno/r/clarity/clarity.gno. Keep in sync.
export const LIMITS = {
  title: 120,
  description: 1000,
  category: 24,
  note: 280,
  minStakeUgnot: 1_000_000n,
  minDurationSec: 10 * 60,
  maxDurationSec: 365 * 24 * 60 * 60,
  resolveGraceSec: 7 * 24 * 60 * 60,
} as const;
