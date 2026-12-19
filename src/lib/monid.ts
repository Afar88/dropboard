// Monid crowd-signal integration.
// Monid exposes pay-per-call social data APIs (X search, Reddit, TikTok) at api.monid.ai.
// Every call is priced before it runs; we hard-cap per query.

type CrowdResult = {
  posts: number;
  negativePct: number;
  positivePct: number;
  sampleNegative: string[];
  costUsd: string | null;
  available: boolean;
};

const NEGATIVE_WORDS = [
  "scam", "fake", "never received", "no reward", "didn't get", "did not get", "volume required",
  "need to trade", "not free", "waste", "locked", "can't withdraw", "cannot withdraw", "kyc hell",
  "rug", "ripoff", "rip off", "scammy", "bait", "scummy", "fraud",
];

export async function monidCrowdSignal(query: string, apiKey: string): Promise<CrowdResult> {
  try {
    const res = await fetch("https://api.monid.ai/v1/x/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ query, limit: 30, product: "x_search_recent" }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      return { posts: 0, negativePct: 0, positivePct: 0, sampleNegative: [], costUsd: null, available: false };
    }
    const data = await res.json();
    const posts: any[] = data?.posts ?? data?.tweets ?? data?.results ?? data?.data ?? [];
    const texts = posts.map((p) => String(p?.text ?? p?.content ?? "")).filter(Boolean);
    const neg = texts.filter((t) => {
      const l = t.toLowerCase();
      return NEGATIVE_WORDS.some((w) => l.includes(w));
    });
    const postsCount = texts.length;
    const negativePct = postsCount ? Math.round((neg.length / postsCount) * 100) : 0;
    const costUsd = typeof data?.cost_usd === "number" ? `$${data.cost_usd.toFixed(4)}` : data?.cost?.usd ?? null;
    return {
      posts: postsCount,
      negativePct,
      positivePct: 100 - negativePct,
      sampleNegative: neg.slice(0, 3).map((t) => t.slice(0, 220)),
      costUsd,
      available: true,
    };
  } catch {
    return { posts: 0, negativePct: 0, positivePct: 0, sampleNegative: [], costUsd: null, available: false };
  }
}
