export type Campaign = {
  exchange: string;          // binance | okx | bitget | kucoin | x
  code: string;              // stable id for detail fetches
  title: string;
  url: string;
  catalog: string;
  releasedUtc: string;       // ISO
  keywordHint: "FREE" | "CHEAP" | "PAID" | "OTHER";
};

export type FeedResult = {
  campaigns: Campaign[];
  errors: string[];
  failed: string[];
  perExchange: Record<string, number>;
};
