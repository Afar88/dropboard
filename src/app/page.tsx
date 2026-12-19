import Link from "next/link";

export default function Landing() {
  return (
    <main style={{ background: "#0a0c10", color: "#eef1f6", minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 1060, margin: "0 auto", padding: "0 24px" }}>
        <nav style={{ display: "flex", alignItems: "center", gap: 12, padding: "22px 0" }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Drop<span style={{ color: "#f5a524" }}>board</span></div>
          <div style={{ color: "#8a94a6", fontSize: 13 }}>airdrop intelligence as UI, not text</div>
          <Link href="/app" style={{ marginLeft: "auto", background: "#f5a524", color: "#1a1206", fontWeight: 800, fontSize: 14, padding: "11px 22px", borderRadius: 9, textDecoration: "none" }}>
            Open the board →
          </Link>
        </nav>

        <section style={{ padding: "84px 0 60px", textAlign: "center" }}>
          <div style={{ color: "#f5a524", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2.5, marginBottom: 20 }}>
            Burn The Chat · Application track
          </div>
          <h1 style={{ fontSize: "clamp(34px, 5.5vw, 56px)", fontWeight: 800, lineHeight: 1.12, letterSpacing: -0.5, maxWidth: 820, margin: "0 auto 20px" }}>
            Exchanges bury free money under fine print. <span style={{ color: "#f5a524" }}>This reads the fine print.</span>
          </h1>
          <p style={{ color: "#8a94a6", fontSize: 17.5, lineHeight: 1.6, maxWidth: 620, margin: "0 auto 34px" }}>
            Dropboard scans exchange campaigns daily, judges what's genuinely free, and proves every verdict with the exact sentence from the official post — then renders the answer as a board you use, not a paragraph you read.
          </p>
          <Link href="/app" style={{ background: "#f5a524", color: "#1a1206", fontWeight: 800, fontSize: 16, padding: "14px 32px", borderRadius: 9, textDecoration: "none", display: "inline-block" }}>
            See today's board — it's live
          </Link>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 16, padding: "30px 0 20px" }}>
          {[
            ["SKIP the traps", "“Zero-fee” campaigns with the excluded pairs buried in paragraph 9 — caught, flagged, proven with the verbatim sentence. Tap the verdict, check the proof yourself.", "#ff5470"],
            ["DO-IT the real ones", "Genuinely free campaigns get a checklist: the exact steps, tappable, with progress that persists. Reading becomes doing.", "#3ddc97"],
            ["The crowd as lie detector", "Every verdict carries X crowd sentiment via Monid — when people are saying “rewards never paid”, you see it quantified next to the official terms.", "#4aa3ff"],
            ["Cost as a feature", "Every scan shows what it cost — $0.002 at a time. The pricing model of the data layer, visible in the product itself.", "#a78bfa"],
          ].map(([t, d, c]) => (
            <div key={t as string} style={{ background: "#10141c", border: "1px solid #1d2432", borderTop: `3px solid ${c}`, borderRadius: 14, padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>{t}</h3>
              <p style={{ color: "#8a94a6", fontSize: 14, lineHeight: 1.6 }}>{d}</p>
            </div>
          ))}
        </section>

        <section style={{ padding: "56px 0 30px", textAlign: "center" }}>
          <h2 style={{ fontSize: "clamp(24px, 3.2vw, 34px)", fontWeight: 800, marginBottom: 14 }}>Every answer a different shape</h2>
          <p style={{ color: "#8a94a6", fontSize: 15, maxWidth: 560, margin: "0 auto 36px" }}>
            Trap verdicts get red cards with proof panels. Real opportunities get checklists. Expiring ones tick down live. That's what answers-as-UI means.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, maxWidth: 900, margin: "0 auto" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/shot-trap.png" alt="A SKIP verdict with the verbatim proof sentence" style={{ width: "100%", borderRadius: 12, border: "1px solid #1d2432" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/shot-doit.png" alt="A DO-IT verdict with checklist and crowd meter" style={{ width: "100%", borderRadius: 12, border: "1px solid #1d2432" }} />
          </div>
          <div style={{ marginTop: 42 }}>
            <Link href="/app" style={{ background: "#f5a524", color: "#1a1206", fontWeight: 800, fontSize: 16, padding: "14px 32px", borderRadius: 9, textDecoration: "none", display: "inline-block" }}>
              Open the board →
            </Link>
          </div>
        </section>

        <footer style={{ borderTop: "1px solid #1d2432", padding: "26px 0", marginTop: 50, textAlign: "center", color: "#8a94a6", fontSize: 13 }}>
          Built for Burn The Chat (OpenUI) · <a href="https://github.com/Afar88/dropboard" style={{ color: "#f5a524", textDecoration: "none" }}>GitHub</a> · crowd intelligence by Monid · data: Binance, OKX, Bitget, KuCoin public announcements
        </footer>
      </div>
    </main>
  );
}
