import type { Campaign, FeedResult } from "./types";

const FREE = ["free", "airdrop", "quiz", "learn", "wotd", "word of the day", "check-in", "check in", "bonus", "reward", "giveaway", "red packet", "mystery box"];
const CHEAP = ["deposit", "stake", "subscribe", "savings", "earn", "hold"];
const PAID = ["trade", "trading volume", "net purchase", "buy", "competition", "tournament", "volume"];

const MAINTENANCE = /resum(e|ing|es)|suspend(ing|s)? .*(deposit|withdrawal)|(deposit|withdrawal).*service|will launch.*(perpetual|contract|futures)|delist/i;

export function classify(title: string): Campaign["keywordHint"] {
  const t = title.toLowerCase();
  // Network maintenance notices are not campaigns at all — they only keyword-hit by accident.
  if (MAINTENANCE.test(title)) return "OTHER";
  if (PAID.some((k) => t.includes(k))) return "PAID";
  if (CHEAP.some((k) => t.includes(k))) return "CHEAP";
  if (FREE.some((k) => t.includes(k))) return "FREE";
  return "OTHER";
}

const HEADERS = {
  "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36",
  accept: "application/json",
  clienttype: "web",
  lang: "en",
};

async function getJson(url: string, timeoutMs = 15000): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

// ---------- Binance ----------
const BINANCE_CATALOGS: Record<number, string> = { 93: "Latest Activities", 128: "Airdrop", 48: "New Listings" };

async function scanBinance(days: number): Promise<{ rows: Campaign[]; errors: string[] }> {
  const cutoff = Date.now() - days * 86400_000;
  const rows: Campaign[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const [cidStr, name] of Object.entries(BINANCE_CATALOGS)) {
    const cid = Number(cidStr);
    try {
      const url = `https://www.binance.com/bapi/apex/v1/public/apex/cms/article/list/query?type=1&pageNo=1&pageSize=20&catalogId=${cid}`;
      const data = await getJson(url);
      const articles = data?.data?.catalogs?.[0]?.articles ?? [];
      for (const a of articles) {
        if (a.releaseDate < cutoff || seen.has(a.code)) continue;
        seen.add(a.code);
        rows.push({
          exchange: "binance",
          code: `binance:${a.code}`,
          title: a.title,
          catalog: name,
          releasedUtc: iso(a.releaseDate),
          keywordHint: classify(a.title),
          url: `https://www.binance.com/en/support/announcement/detail/${a.code}`,
        });
      }
    } catch (e: any) {
      errors.push(`binance/${name}: ${e?.message ?? e}`);
    }
  }
  return { rows, errors };
}

// ---------- Bitget ----------
const KEEP_TYPES = new Set(["latest_news", "activities", "new_listing", "airdrop"]);
const DROP_SUBTYPES = new Set(["delisting"]);

async function scanBitget(days: number): Promise<{ rows: Campaign[]; errors: string[] }> {
  const cutoff = Date.now() - days * 86400_000;
  const rows: Campaign[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  try {
    let cursor: string | null = null;
    for (let page = 0; page < 4; page++) {
      const url = `https://api.bitget.com/api/v2/public/annoucements?language=en_US&limit=10${cursor ? `&cursor=${cursor}` : ""}`;
      const payload = await getJson(url);
      if (String(payload?.code) !== "00000") throw new Error(`code ${payload?.code}: ${payload?.msg}`);
      const data: any[] = payload?.data ?? [];
      if (!data.length) break;
      for (const a of data) {
        const t = Number(a.cTime || 0);
        if (t < cutoff || seen.has(a.annId)) continue;
        if (a.annSubType && DROP_SUBTYPES.has(a.annSubType)) continue;
        seen.add(a.annId);
        rows.push({
          exchange: "bitget",
          code: `bitget:${a.annId}`,
          title: a.annTitle ?? "",
          catalog: `${a.annType ?? ""}/${a.annSubType ?? ""}`,
          releasedUtc: iso(t),
          keywordHint: classify(a.annTitle ?? ""),
          url: `https://www.bitget.com/support/articles/${a.annId}`,
        });
      }
      if (Number(data[data.length - 1].cTime || 0) < cutoff) break;
      cursor = data[data.length - 1].annId;
    }
  } catch (e: any) {
    errors.push(`bitget: ${e?.message ?? e}`);
  }
  return { rows, errors };
}

// ---------- KuCoin ----------
async function scanKucoin(days: number): Promise<{ rows: Campaign[]; errors: string[] }> {
  const cutoff = Date.now() - days * 86400_000;
  const rows: Campaign[] = [];
  const errors: string[] = [];
  try {
    const url = "https://api.kucoin.com/api/v3/announcements?annType=activities&lang=en_US&pageSize=20";
    const payload = await getJson(url);
    const items = payload?.data?.items ?? [];
    for (const a of items) {
      const t = Number(a.cTime ?? a.publishTime ?? 0);
      if (t < cutoff) continue;
      rows.push({
        exchange: "kucoin",
        code: `kucoin:${a.annId ?? a.id ?? t}`,
        title: a.title ?? "",
        catalog: a.annType ?? "activities",
        releasedUtc: iso(t),
        keywordHint: classify(a.title ?? ""),
        url: `https://www.kucoin.com/news/articles/${a.annId ?? a.id ?? ""}`,
      });
    }
  } catch (e: any) {
    errors.push(`kucoin: ${e?.message ?? e} (geo-blocked for US/cloud IPs — X posts cover it)`);
  }
  return { rows, errors };
}

// ---------- Aggregator ----------
export async function scanCampaigns(days: number, exchanges?: string[]): Promise<FeedResult> {
  const all = ["binance", "bitget", "kucoin"];
  const wanted = exchanges?.length ? exchanges.filter((e) => all.includes(e)) : all;
  const scanners: Record<string, (d: number) => Promise<{ rows: Campaign[]; errors: string[] }>> = {
    binance: scanBinance,
    bitget: scanBitget,
    kucoin: scanKucoin,
  };
  const results = await Promise.all(wanted.map((e) => scanners[e](days)));
  const rows: Campaign[] = [];
  const errors: string[] = [];
  const perExchange: Record<string, number> = {};
  const failed: string[] = [];
  results.forEach((r, i) => {
    rows.push(...r.rows);
    errors.push(...r.errors);
    perExchange[wanted[i]] = r.rows.length;
    if (r.errors.length && r.rows.length === 0) failed.push(wanted[i]);
  });
  rows.sort((a, b) => b.releasedUtc.localeCompare(a.releasedUtc));
  return { campaigns: rows, errors, failed, perExchange };
}

// ---------- Details ----------
export async function fetchCampaignDetail(code: string): Promise<{ text: string; url: string; error?: string }> {
  try {
    if (code.startsWith("binance:")) return await fetchBinanceDetail(code.slice(8));
    if (code.startsWith("bitget:")) return await fetchBitgetDetail(code.slice(7));
    if (code.startsWith("kucoin:")) return await fetchKucoinDetail(code.slice(7));
    if (code.startsWith("x:")) return { text: "(X post text provided inline)", url: "" };
    return { text: "", url: "", error: `unknown campaign code ${code}` };
  } catch (e) {
    return { text: "", url: "", error: `could not read the official post: ${(e as Error).message}` };
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h\d|div|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

async function fetchBinanceDetail(hex: string): Promise<{ text: string; url: string }> {
  const url = `https://www.binance.com/bapi/apex/v1/public/apex/cms/article/detail/query?articleCode=${hex}`;
  const data = await getJson(url);
  const article = data?.data;
  const body = article?.body ?? "";
  let text = "";
  if (typeof body === "string" && body.trim().startsWith("{")) {
    try {
      text = flattenBinanceTree(JSON.parse(body));
    } catch {
      text = stripHtml(body);
    }
  } else if (typeof body === "object") {
    text = flattenBinanceTree(body);
  } else {
    text = stripHtml(String(body));
  }
  return {
    text: `${article?.title ?? ""}\n\n${text}`.trim(),
    url: `https://www.binance.com/en/support/announcement/detail/${hex}`,
  };
}

function flattenBinanceTree(tree: any): string {
  const BLOCK = new Set(["p", "li", "h1", "h2", "h3", "h4", "h5", "tr", "div", "ul", "ol", "table", "br", "blockquote", "section"]);
  const out: string[] = [];
  const walk = (n: any) => {
    if (n == null) return;
    if (typeof n === "string") { out.push(n); return; }
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.node === "text") out.push(n.text ?? "");
    const kids = n.child ?? n.children;
    if (Array.isArray(kids)) kids.forEach(walk);
    const tag = n.tag ?? n.type;
    if (tag === "td" || tag === "th") out.push(" | ");
    else if (BLOCK.has(tag)) out.push("\n");
  };
  walk(tree);
  return out.join("")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function fetchBitgetDetail(annId: string): Promise<{ text: string; url: string }> {
  const pageUrl = `https://www.bitget.com/support/articles/${annId}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(pageUrl, { headers: { ...HEADERS, accept: "text/html" }, signal: ctrl.signal });
    const html = await res.text();
    const m = html.match(/data-article-content="true"[^>]*>([\s\S]*?)<\/article/i) ?? html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    const text = stripHtml(m ? m[1] : html).slice(0, 12000);
    return { text, url: pageUrl };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchKucoinDetail(annId: string): Promise<{ text: string; url: string }> {
  const pageUrl = `https://www.kucoin.com/news/articles/${annId}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(pageUrl, { headers: { ...HEADERS, accept: "text/html" }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} (KuCoin geo-blocks cloud IPs)`);
    const html = await res.text();
    const m = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    return { text: stripHtml(m ? m[1] : html).slice(0, 12000), url: pageUrl };
  } finally {
    clearTimeout(timer);
  }
}
