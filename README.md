# Dropboard

**Airdrop intelligence, rendered as UI — never a wall of text.**

Crypto exchanges bury genuinely-free campaigns under trading-volume traps, deposit requirements, and fine print. Dropboard reads the official announcements so you don't have to — and instead of *telling* you the answer in paragraphs, it **renders the answer as an interface**: verdict cards you tap, proof you can check in one click, countdowns that tick, checklists you actually check off.

Built for the [Burn The Chat](https://www.burnthechat.com) buildathon (Application track) with [OpenUI](https://www.openui.com) and [Monid](https://monid.ai).

**Live app:** https://dropboard-inky.vercel.app

---

## What it does

Ask anything — *"what's actually free this week?"*, *"is that new giveaway a trap?"*, *"what ends in the next 48 hours?"* — and the answer streams in as native UI, built live per question:

- **Campaign cards** — exchange, verdict (`do-it` / `maybe` / `skip` / `unverified`), reward, live countdown to deadline, red flags pulled from the fine print, link to the official post.
- **Sentence-level proof** — every load-bearing claim gets an EvidencePanel: the exact sentence from the official post, quoted verbatim and highlighted, so you can check the AI in one tap instead of trusting it.
- **Crowd-signal meter** — what X actually says about the campaign, quantified: posts found, % negative (scam complaints, missing rewards, hidden volume requirements), powered by Monid pay-per-call X search.
- **Scan cost meter** — because Monid prices every call upfront, the app shows exactly what the crowd research cost, live in the answer. The pricing model *is* a UI feature.
- **Do-it checklists** — the concrete steps as tappable checkboxes, persisted in the browser, so reading becomes doing.

## How it works

```
Binance / Bitget / KuCoin announcement APIs ──┐
                                              ├─→ feed layer (TS, server-side)
                                              │   scans, classifies, dedupes
                                              ↓
user question ──→ OpenUI agent ──→ tools ──→ read each post's full text
                    (LangGraph)       ├────→ crowd_signal via Monid X search
                                      ↓
                          judge: free? volume trap? region-locked?
                                      ↓
              model streams OpenUI Lang ──→ renderer draws cards/panels/gauges
                                              as tokens arrive
```

The agent never writes a verdict it didn't read the post for. Posts it can't read (KuCoin geo-blocks cloud IPs, honestly) degrade to `unverified` instead of a hallucinated judgment.

## Monid usage — the second witness

Official documents tell you what a campaign *claims*. The crowd tells you what it *is*. Dropboard calls Monid's X search (`scrapecreators /twitter/search-posts`) when judging a campaign, quantifies negative sentiment, and renders it into the card — plus the exact cost of the query, since Monid returns pricing per call. Scam campaigns get exposed by their replies faster than by any documentation.

## Stack

- **OpenUI** — LangGraph agent, `defineComponent` component library extension (5 custom components), streaming generative UI, free-tier model
- **Monid** — pay-per-call X crowd-signal data
- **Next.js 15 / TypeScript** on Vercel
- Exchange feeds reverse-engineered from [airdrop-scout](https://github.com/Afar88/airdrop-scout) (same author — pipeline proven in production)

## Run it

```bash
npm install
# .env needs: THESYS_API_KEY (OpenUI Gateway), MONID_API_KEY (monid.ai)
npm run dev
```

## Repo layout

- `src/agent.ts` — the agent: tools + instructions + system prompt
- `src/lib/feeds/` — Binance/Bitget/KuCoin announcement scanners (typed TS port)
- `src/lib/monid.ts` — Monid crowd-signal integration (verified against the live API)
- `src/lib/library.ts` — OpenUI component library extension: CampaignCard, EvidencePanel, CrowdGauge, DoChecklist, ScanCostMeter
- `src/components/scout/` — the five custom components' renderers
