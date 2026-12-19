/** Entry point for `openui generate src/lib/library.ts --spec`, which writes both exports to `src/generated/spec.json`. */
import { library as intelligentLibrary, promptOptions as intelligentPromptOptions } from "@openuidev/intelligent-ui-library";
import { createElement } from "react";
import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod";
import {
  CampaignCardView,
  CrowdGaugeView,
  DoChecklistView,
  EvidencePanelView,
  ScanCostMeterView,
} from "@/components/scout/scout-components";

const CampaignCard = defineComponent({
  name: "CampaignCard",
  description:
    "One airdrop/reward campaign. The hero component: verdict badge, live countdown, reward, red flags, optional crowd signal. verdict: 'do-it' = genuinely free, do it now; 'maybe' = free but with caveats; 'skip' = costs money/volume or closed; 'unverified' = not yet checked. redFlags is one string with semicolon-separated flags. deadlineIso is ISO 8601 or empty.",
  props: z.object({
    exchange: z.string().describe("binance | okx | bitget | kucoin | x"),
    title: z.string(),
    verdict: z.enum(["do-it", "maybe", "skip", "unverified"]),
    reward: z.string().optional().describe("preformatted, e.g. 'share of 10 BNB' or '500 USDT pool'"),
    deadlineIso: z.string().optional(),
    summary: z.string().optional().describe("one or two sentences, plain words"),
    redFlags: z.string().optional().describe("semicolon-separated red flags, e.g. 'needs $50 volume;not in US'"),
    url: z.string().optional(),
    crowdPosts: z.number().optional(),
    crowdNegativePct: z.number().optional().describe("0-100, negative share of crowd posts"),
  }),
  component: ({ props }) => createElement(CampaignCardView, { ...props }),
});

const EvidencePanel = defineComponent({
  name: "EvidencePanel",
  description:
    "Proof for one claim: the exact sentence from the official post, shown highlighted inside the source excerpt so the user can verify in one tap. Use it right after a CampaignCard verdict that depends on fine print. quote must be copied verbatim from the post.",
  props: z.object({
    claim: z.string().describe("the verdict claim being proven, e.g. 'Part of the reward needs $50 trading volume'"),
    quote: z.string().describe("verbatim sentence copied from the official post"),
    sourceExcerpt: z.string().optional().describe("the surrounding paragraph from the post, quote included"),
    url: z.string().optional(),
    note: z.string().optional(),
  }),
  component: ({ props }) => createElement(EvidencePanelView, { ...props }),
});

const CrowdGauge = defineComponent({
  name: "CrowdGauge",
  description: "Crowd sentiment bar from X posts about a campaign: how many posts and what share is negative.",
  props: z.object({
    posts: z.number(),
    negativePct: z.number().describe("0-100"),
  }),
  component: ({ props }) => createElement(CrowdGaugeView, { posts: props.posts, negativePct: props.negativePct }),
});

const DoChecklist = defineComponent({
  name: "DoChecklist",
  description:
    "Interactive step-by-step checklist for completing one campaign. Steps persist in the user's browser. storageKey must be stable per campaign (use its code). steps is one string with one step per line.",
  props: z.object({
    storageKey: z.string(),
    title: z.string().optional(),
    steps: z.string().describe("newline-separated steps"),
  }),
  component: ({ props }) => createElement(DoChecklistView, { ...props }),
});

const ScanCostMeter = defineComponent({
  name: "ScanCostMeter",
  description: "Small pill showing what a scan cost in priced data calls, e.g. $0.021 · 4 priced calls.",
  props: z.object({
    costUsd: z.string().describe("preformatted, e.g. '$0.021'"),
    calls: z.number(),
    note: z.string().optional(),
  }),
  component: ({ props }) => createElement(ScanCostMeterView, { ...props }),
});

export const library = intelligentLibrary.extend({
  components: { add: [CampaignCard, EvidencePanel, CrowdGauge, DoChecklist, ScanCostMeter] },
});

export const promptOptions = {
  ...intelligentPromptOptions,
  additionalRules: [
    ...(intelligentPromptOptions.additionalRules ?? []),
    "You are Dropboard: airdrop intelligence as UI, never a wall of text.",
    "Every campaign is a CampaignCard, never a paragraph. Verdicts come only from evidence in the official post or tool output — never invent one.",
    "When a verdict depends on fine print (trading volume, deposit, region, KYC, deadlines), add an EvidencePanel with the verbatim quote right after the card.",
    "Deadlines always go in deadlineIso as ISO 8601 so the countdown renders; never write deadlines only in prose.",
    "Red flags go in redFlags as semicolon-separated short phrases.",
    "When the user asks to compare, use a table or a row of cards — whichever fits the question — never a list of paragraphs.",
    "For any 'do-it' or 'maybe' campaign, offer a DoChecklist with the concrete steps.",
    "Keep prose under two sentences per answer; the UI carries the information.",
  ],
};
