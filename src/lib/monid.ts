// Monid crowd-signal integration.
// Monid exposes pay-per-call social data APIs (X search, Reddit, TikTok) at api.monid.ai.
// Verified shape: POST /v1/run {provider, endpoint, input:{queryParams:{query}}} →
// { output: { posts: [...] }, cost: { value, currency } }. Cost is returned per call, no guessing.

export type CrowdResult = {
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
  "rug", "ripoff", "rip off", "scammy", "bait", "scummy", "fraud", "never paid", "didn't receive",
  "did not receive", "not eligible", "excluded", "unfair",
];

function tweetText(post: any): string {
  const legacy = post?.legacy;
  if (legacy?.full_text) {
    const note = post?.note_tweet?.note_tweet_results?.result?.text;
    return typeof note === "string" && note.length > legacy.full_text.length ? note : legacy.full_text;
  }
  return "";
}

export async function monidCrowdSignal(query: string, apiKey: string): Promise<CrowdResult> {
  const empty: CrowdResult = { posts: 0, negativePct: 0, positivePct: 0, sampleNegative: [], costUsd: null, available: false };
  try {
    const res = await fetch("https://api.monid.ai/v1/run", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        provider: "scrapecreators",
        endpoint: "/twitter/search-posts",
        input: { queryParams: { query } },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return empty;
    const data = await res.json();
    if (data?.status !== "COMPLETED" || !data?.output?.success) return empty;

    const posts: any[] = Array.isArray(data.output.posts) ? data.output.posts : [];
    const texts = posts.map(tweetText).filter((t: string) => t.length > 10);
    if (!texts.length) return { ...empty, available: true, costUsd: costString(data) };

    const negative = texts.filter((t: string) => {
      const low = t.toLowerCase();
      return NEGATIVE_WORDS.some((w) => low.includes(w));
    });
    const negativePct = Math.round((negative.length / texts.length) * 100);
    return {
      posts: texts.length,
      negativePct,
      positivePct: 100 - negativePct,
      sampleNegative: negative.slice(0, 3).map((t: string) => t.slice(0, 280)),
      costUsd: costString(data),
      available: true,
    };
  } catch {
    return empty;
  }
}

function costString(data: any): string | null {
  const v = data?.cost?.value;
  return typeof v === "number" ? `$${v.toFixed(5)}` : null;
}
