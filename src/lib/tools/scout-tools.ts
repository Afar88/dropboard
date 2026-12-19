import { scanCampaigns, fetchCampaignDetail } from "@/lib/feeds";

// Simple in-process cache: a scan is reused for 10 minutes so a chat doesn't hammer the exchanges.
let cache: { at: number; days: number; result: Awaited<ReturnType<typeof scanCampaigns>> } | null = null;

export async function listCampaigns(days = 3, exchange?: string) {
  const wanted = exchange && exchange !== "all" ? [exchange] : undefined;
  const useCache = !wanted && cache && cache.days >= days && Date.now() - cache.at < 10 * 60 * 1000;
  const result = useCache
    ? cache!.result
    : await scanCampaigns(days, wanted);
  if (!wanted) cache = { at: Date.now(), days, result };

  // Signal first: FREE/CHEAP/PAID hints are potential campaigns; OTHER is maintenance noise.
  // A plain recency cap starves real campaigns out of the list (Bitget posts maintenance daily).
  const signal = result.campaigns.filter((c) => c.keywordHint !== "OTHER");
  const noise = result.campaigns.filter((c) => c.keywordHint === "OTHER");
  const picked = [...signal, ...noise.slice(0, 4)].slice(0, 30);
  const campaigns = picked.map((c) => ({
    exchange: c.exchange,
    code: c.code,
    title: c.title,
    catalog: c.catalog,
    releasedUtc: c.releasedUtc,
    keywordHint: c.keywordHint,
    url: c.url,
  }));
  return {
    total: result.campaigns.length,
    signalCount: signal.length,
    shown: campaigns.length,
    perExchange: result.perExchange,
    campaigns,
    errors: result.errors,
    note: "These are the campaigns worth judging — maintenance noise is filtered out. Pass a campaign's code to get_campaign_details to read the full official post. keywordHint is a rough title guess only — always read the post before a verdict, and read EVERY FREE or CHEAP hint before concluding nothing is free.",
  };
}

export async function getCampaignDetails(code: string) {
  const d = await fetchCampaignDetail(code);
  return {
    code,
    url: d.url,
    text: d.text.slice(0, 9000),
    truncated: d.text.length > 9000,
    error: (d as { error?: string }).error,
    note: "This is the official post text. Quote verdict evidence verbatim from it. If error is set, the post could not be read — judge it unverified, never invent.",
  };
}

// ---- Monid crowd signal ----
// MONID_API_KEY env var; absent -> graceful null so the app works pre-Monid.

export async function crowdSignal(query: string): Promise<{
  posts: number;
  negativePct: number;
  positivePct: number;
  sampleNegative: string[];
  costUsd: string | null;
  available: boolean;
}> {
  const key = process.env.MONID_API_KEY;
  if (!key) {
    return { posts: 0, negativePct: 0, positivePct: 0, sampleNegative: [], costUsd: null, available: false };
  }
  // Implemented in monid.ts once the key exists; kept as a seam.
  const { monidCrowdSignal } = await import("@/lib/monid");
  return monidCrowdSignal(query, key);
}
