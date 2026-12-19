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

  const campaigns = result.campaigns.slice(0, 25).map((c) => ({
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
    shown: campaigns.length,
    perExchange: result.perExchange,
    campaigns,
    errors: result.errors,
    note: "Pass a campaign's code to get_campaign_details to read the full official post. keyword_hint is a rough title guess only — always read the post before a verdict.",
  };
}

export async function getCampaignDetails(code: string) {
  const d = await fetchCampaignDetail(code);
  return {
    code,
    url: d.url,
    text: d.text.slice(0, 9000),
    truncated: d.text.length > 9000,
    note: "This is the official post text. Quote verdict evidence verbatim from it.",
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
