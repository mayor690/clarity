export type MarketState = "open" | "awaiting" | "resolved" | "void";
export type Outcome = "none" | "yes" | "no";
export type Side = "yes" | "no";

/** Shape returned by the realm's MarketJSON / ListJSON. Amounts are ugnot strings. */
export interface Market {
  id: number;
  title: string;
  description: string;
  category: string;
  note: string;
  creator: string;
  resolver: string;
  createdAt: number;
  endTime: number;
  resolvedAt: number;
  yesPool: string;
  noPool: string;
  yesBps: number;
  traders: number;
  state: MarketState;
  outcome: Outcome;
}

export interface Position {
  yes: string;
  no: string;
  claimed: boolean;
  claimable: string;
}

export interface PortfolioItem {
  market: Market;
  position: Position;
}

export interface Trade {
  trader: string;
  side: Side;
  amount: string;
  at: number;
}

export interface Stats {
  markets: number;
  volume: string;
}

export interface MarketList {
  total: number;
  markets: Market[];
}
