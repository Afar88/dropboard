"use client";

import React, { useEffect, useMemo, useState } from "react";

/* ---------- shared bits ---------- */

const VERDICT_STYLE: Record<string, { bg: string; fg: string; ring: string; label: string }> = {
  "do-it": { bg: "rgba(34,197,94,0.14)", fg: "#22c55e", ring: "rgba(34,197,94,0.45)", label: "DO IT" },
  maybe: { bg: "rgba(234,179,8,0.14)", fg: "#eab308", ring: "rgba(234,179,8,0.45)", label: "MAYBE" },
  skip: { bg: "rgba(239,68,68,0.12)", fg: "#ef4444", ring: "rgba(239,68,68,0.4)", label: "SKIP" },
  unverified: { bg: "rgba(148,163,184,0.12)", fg: "#94a3b8", ring: "rgba(148,163,184,0.35)", label: "UNVERIFIED" },
};

const EXCHANGE_COLOR: Record<string, string> = {
  binance: "#f0b90b",
  okx: "#9e9e9e",
  bitget: "#00f0ff",
  kucoin: "#24ae8f",
  x: "#e7e9ea",
};

export function useCountdown(deadlineIso?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadlineIso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadlineIso]);
  return useMemo(() => {
    if (!deadlineIso) return null;
    const target = new Date(deadlineIso).getTime();
    if (Number.isNaN(target)) return null;
    const diff = target - now;
    const past = diff < 0;
    const abs = Math.abs(diff);
    const d = Math.floor(abs / 86400000);
    const h = Math.floor((abs % 86400000) / 3600000);
    const m = Math.floor((abs % 3600000) / 60000);
    const s = Math.floor((abs % 60000) / 1000);
    const text = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
    return { text, past, urgent: !past && diff < 48 * 3600000 };
  }, [deadlineIso, now]);
}

/* ---------- CampaignCard ---------- */

export type CampaignCardViewProps = {
  exchange: string;
  title: string;
  verdict: string;
  reward?: string | null;
  deadlineIso?: string | null;
  summary?: string | null;
  redFlags?: string | null; // semicolon-joined, keeps props flat for the model
  url?: string | null;
  crowdPosts?: number | null;
  crowdNegativePct?: number | null;
};

export function CampaignCardView(p: CampaignCardViewProps) {
  const v = VERDICT_STYLE[p.verdict] ?? VERDICT_STYLE.unverified;
  const cd = useCountdown(p.deadlineIso);
  const flags = (p.redFlags ?? "").split(";").map((s) => s.trim()).filter(Boolean);
  const exColor = EXCHANGE_COLOR[p.exchange] ?? "#94a3b8";
  return (
    <div
      style={{
        border: "1px solid rgba(148,163,184,0.18)",
        borderLeft: `3px solid ${v.fg}`,
        borderRadius: 12,
        padding: "14px 16px",
        background: "rgba(148,163,184,0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxWidth: 640,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 0.6,
            textTransform: "uppercase",
            color: exColor,
            border: `1px solid ${exColor}44`,
            borderRadius: 6,
            padding: "2px 7px",
          }}
        >
          {p.exchange}
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 0.8,
            color: v.fg,
            background: v.bg,
            border: `1px solid ${v.ring}`,
            borderRadius: 6,
            padding: "2px 8px",
          }}
        >
          {v.label}
        </span>
        {cd && (
          <span
            style={{
              marginLeft: "auto",
              fontSize: 12,
              fontVariantNumeric: "tabular-nums",
              fontWeight: 600,
              color: cd.past ? "#64748b" : cd.urgent ? "#f97316" : "#94a3b8",
            }}
          >
            {cd.past ? `ended ${cd.text} ago` : `⏱ ${cd.text} left`}
          </span>
        )}
      </div>
      <div style={{ fontSize: 15, fontWeight: 650, lineHeight: 1.35 }}>{p.title}</div>
      {p.reward && (
        <div style={{ fontSize: 13, color: "#a5b4fc" }}>
          <span style={{ opacity: 0.7 }}>reward&nbsp;</span>
          <strong>{p.reward}</strong>
        </div>
      )}
      {p.summary && <div style={{ fontSize: 13.5, lineHeight: 1.5, opacity: 0.85 }}>{p.summary}</div>}
      {flags.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {flags.map((f, i) => (
            <div key={i} style={{ fontSize: 12.5, color: "#f87171", display: "flex", gap: 6 }}>
              <span>⚑</span>
              <span>{f}</span>
            </div>
          ))}
        </div>
      )}
      {typeof p.crowdPosts === "number" && p.crowdPosts > 0 && (
        <CrowdGaugeView posts={p.crowdPosts} negativePct={p.crowdNegativePct ?? 0} compact />
      )}
      {p.url && (
        <a href={p.url} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: "#60a5fa", textDecoration: "none" }}>
          open the official post ↗
        </a>
      )}
    </div>
  );
}

/* ---------- EvidencePanel ---------- */

export type EvidencePanelViewProps = {
  claim: string;
  quote: string;
  sourceExcerpt?: string | null;
  url?: string | null;
  note?: string | null;
};

export function EvidencePanelView(p: EvidencePanelViewProps) {
  const excerpt = p.sourceExcerpt ?? "";
  const highlighted = useMemo(() => {
    if (!excerpt || !p.quote) return null;
    const idx = excerpt.toLowerCase().indexOf(p.quote.slice(0, 60).toLowerCase());
    if (idx < 0) return null;
    return {
      before: excerpt.slice(0, idx),
      hit: excerpt.slice(idx, idx + p.quote.length),
      after: excerpt.slice(idx + p.quote.length),
    };
  }, [excerpt, p.quote]);
  return (
    <div
      style={{
        border: "1px dashed rgba(148,163,184,0.3)",
        borderRadius: 12,
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 640,
        background: "rgba(96,165,250,0.04)",
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, color: "#60a5fa", textTransform: "uppercase" }}>
        proof — check it yourself
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.claim}</div>
      <div style={{ fontSize: 13, lineHeight: 1.55, opacity: 0.9 }}>
        {highlighted ? (
          <>
            {highlighted.before}
            <mark style={{ background: "rgba(234,179,8,0.35)", color: "inherit", padding: "0 2px", borderRadius: 2 }}>
              {highlighted.hit}
            </mark>
            {highlighted.after}
          </>
        ) : (
          <blockquote style={{ margin: 0, paddingLeft: 10, borderLeft: "2px solid rgba(234,179,8,0.5)", fontStyle: "italic" }}>
            “{p.quote}”
          </blockquote>
        )}
      </div>
      {p.note && <div style={{ fontSize: 12, opacity: 0.65 }}>{p.note}</div>}
      {p.url && (
        <a href={p.url} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: "#60a5fa", textDecoration: "none" }}>
          read the source post ↗
        </a>
      )}
    </div>
  );
}

/* ---------- CrowdGauge ---------- */

export function CrowdGaugeView({ posts, negativePct, compact }: { posts: number; negativePct: number; compact?: boolean }) {
  const pos = 100 - negativePct;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: compact ? 420 : 560 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, opacity: 0.75 }}>
        <span>crowd signal · {posts} posts on X this week</span>
        <span style={{ color: negativePct > 50 ? "#f87171" : "#4ade80" }}>
          {negativePct > 50 ? `${negativePct}% negative` : `${pos}% positive`}
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 4, background: "rgba(148,163,184,0.15)", overflow: "hidden", display: "flex" }}>
        <div style={{ width: `${pos}%`, background: "#22c55e", transition: "width 0.6s" }} />
        <div style={{ width: `${negativePct}%`, background: "#ef4444", transition: "width 0.6s" }} />
      </div>
    </div>
  );
}

/* ---------- DoChecklist (interactive, persisted) ---------- */

export type DoChecklistViewProps = {
  storageKey: string;
  title?: string | null;
  steps: string; // newline-separated steps — flat props for the model
};

export function DoChecklistView(p: DoChecklistViewProps) {
  const steps = useMemo(() => p.steps.split("\n").map((s) => s.trim()).filter(Boolean), [p.steps]);
  const lsKey = `dropboard-checklist-${p.storageKey}`;
  const [done, setDone] = useState<boolean[]>(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(lsKey) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return steps.map((_, i) => Boolean(arr[i]));
    } catch {
      return steps.map(() => false);
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(lsKey, JSON.stringify(done));
    } catch {
      /* ignore */
    }
  }, [done, lsKey]);
  const doneCount = done.filter(Boolean).length;
  return (
    <div
      style={{
        border: "1px solid rgba(148,163,184,0.18)",
        borderRadius: 12,
        padding: "12px 14px",
        maxWidth: 560,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>{p.title ?? "how to do it"}</span>
        <span style={{ fontSize: 12, opacity: 0.6 }}>
          {doneCount}/{steps.length}
        </span>
      </div>
      <div style={{ height: 4, borderRadius: 3, background: "rgba(148,163,184,0.15)", overflow: "hidden" }}>
        <div style={{ width: `${(doneCount / Math.max(1, steps.length)) * 100}%`, height: "100%", background: "#22c55e", transition: "width 0.4s" }} />
      </div>
      {steps.map((s, i) => (
        <label key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer", fontSize: 13.5, lineHeight: 1.45 }}>
          <input
            type="checkbox"
            checked={done[i] ?? false}
            onChange={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))}
            style={{ marginTop: 3, accentColor: "#22c55e" }}
          />
          <span style={{ opacity: done[i] ? 0.45 : 1, textDecoration: done[i] ? "line-through" : "none" }}>{s}</span>
        </label>
      ))}
    </div>
  );
}

/* ---------- ScanCostMeter ---------- */

export function ScanCostMeterView({ costUsd, calls, note }: { costUsd: string; calls: number; note?: string | null }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontSize: 12,
        color: "#94a3b8",
        border: "1px solid rgba(148,163,184,0.2)",
        borderRadius: 999,
        padding: "4px 12px",
      }}
      title={note ?? undefined}
    >
      <span style={{ width: 7, height: 7, borderRadius: 4, background: "#22c55e", display: "inline-block" }} />
      <span>
        this scan cost <strong style={{ color: "#e2e8f0" }}>{costUsd}</strong> · {calls} priced call{calls === 1 ? "" : "s"}
      </span>
    </div>
  );
}
