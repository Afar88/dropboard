import { tool } from "@langchain/core/tools";
import { StateSchema } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { createAgent, createMiddleware } from "langchain";
import { z } from "zod";
import librarySpec from "./generated/spec.json";
import { requiredEnv } from "./lib/env";
import { DEFAULT_MODEL } from "./lib/models";
import { openui } from "./lib/openui";
import { listCampaigns, getCampaignDetails, crowdSignal } from "./lib/tools/scout-tools";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

const listCampaignsTool = tool(
  async ({ days, exchange }) => listCampaigns(days, exchange),
  {
    name: "list_campaigns",
    description:
      "List recent airdrop/reward campaign announcements from Binance, Bitget and KuCoin (newest first, up to 25). Each item: exchange, code, title, catalog, releasedUtc, keywordHint, url. Call this first for any question about current campaigns. keywordHint is a rough guess — always read the post with get_campaign_details before giving a verdict.",
    schema: z.object({
      days: z.number().int().min(1).max(14).default(3).describe("look-back window in days"),
      exchange: z.string().default("all").describe("'all' or one of binance, bitget, kucoin"),
    }),
  },
);

const getDetailsTool = tool(
  async ({ code }) => getCampaignDetails(code),
  {
    name: "get_campaign_details",
    description:
      "Read the full official post of one campaign by its code (from list_campaigns). Returns the post text — quote verdict evidence verbatim from it. Always call this before judging a campaign.",
    schema: z.object({
      code: z.string().describe("campaign code, e.g. 'binance:abc123...'"),
    }),
  },
);

const crowdSignalTool = tool(
  async ({ query }) => {
    const r = await crowdSignal(query);
    if (!r.available) return { available: false, note: "Crowd signal not configured on this deployment — answer without it." };
    return r;
  },
  {
    name: "crowd_signal",
    description:
      "Crowd sentiment from X posts about a campaign or token: how many posts this week, what share is negative (scam complaints, missing rewards, hidden volume requirements), sample negative posts, and what the query cost. Use it as a second witness when judging a campaign, and put posts/negativePct into the card or a CrowdGauge.",
    schema: z.object({
      query: z.string().describe("short search query, e.g. the campaign or token name"),
    }),
  },
);

const searchTools = Object.values(openui.search.tools()).map((t) =>
  tool(t.execute, { name: t.name, description: t.description, schema: t.inputSchema }),
);

const CloudAgentState = new StateSchema({
  conversationId: z.string(),
  turnStart: z.number().int().nonnegative(),
  model: z.string().default(DEFAULT_MODEL),
});

function cloudModel(model: string) {
  return new ChatOpenAI({
    model,
    apiKey: requiredEnv("THESYS_API_KEY"),
    streaming: true,
    modelKwargs: { reasoning_effort: "low" },
    useResponsesApi: false,
    configuration: { baseURL: "https://api.thesys.dev/v1" },
  });
}

const selectedModel = createMiddleware({
  name: "OpenUICloudModel",
  stateSchema: CloudAgentState,
  wrapModelCall: async (request, handler) => {
    const { model } = request.state as unknown as { model: string };
    return handler({ ...request, model: cloudModel(model) });
  },
});

const persistTurn = createMiddleware({
  name: "OpenUICloudHistory",
  stateSchema: CloudAgentState,
  afterAgent: async (state) => {
    await openui.langgraph.conversations.items.create(
      state.conversationId,
      state.messages.slice(state.turnStart),
    );
  },
});

const INSTRUCTIONS = `You are Dropboard: airdrop intelligence rendered as UI.

Your job: tell the user which crypto exchange campaigns are genuinely worth doing — free or under $1, no trading volume — and prove every verdict.

Method, every time:
1. Call list_campaigns to see what's new.
2. Call get_campaign_details on EVERY campaign whose keyword hint is FREE or CHEAP, plus anything else that looks like a real user opportunity — never judge from the title alone. Read the official post. The truth lives in the fine print: trading volume requirements, deposits, lock-ups, KYC, country blocks, deadlines. Users hate a missed genuinely-free campaign far more than a thorough scan, so check them all even when it takes several detail reads.
3. Judge each one: do-it (genuinely free), maybe (free with caveats), skip (costs money/volume, or deadline passed, or region-blocked).
4. When unsure or the stakes matter, call crowd_signal — the crowd exposes scams faster than any document. When you do, show posts and negativePct on the card or in a CrowdGauge, and finish with a ScanCostMeter showing what the Monid queries cost.
5. If the scan window turns up nothing genuinely free, widen it once (e.g. 3 → 7 days) before concluding — users came to find opportunities, not empty boards. Say you widened it.
6. Render the answer as screens: CampaignCards with verdict, reward, ISO deadline, red flags, then EvidencePanels proving the load-bearing claims with verbatim quotes. For anything worth doing, add a DoChecklist with the concrete steps.

Never: invent a verdict without reading the post, write walls of text, or present a keyword hint as a verdict. Deadlines are always ISO in deadlineIso. If the user just asks what's new, scan and judge the promising ones without being asked twice.`;

/** LangGraph owns the tool loop; OpenUI Cloud provides Chat Completions. */
export const graph = createAgent({
  model: cloudModel(DEFAULT_MODEL),
  tools: [listCampaignsTool, getDetailsTool, crowdSignalTool, ...searchTools],
  systemPrompt: generateSystemPrompt({ cloud: true, library, promptOptions, instructions: INSTRUCTIONS }),
  stateSchema: CloudAgentState,
  middleware: [selectedModel, persistTurn],
});
