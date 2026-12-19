import asyncio, edge_tts, os

segs = [
 ("01_hook", "Exchanges bury free money in the fine print. Dropboard reads it for you — and answers with an interface, not a wall of text."),
 ("02_scan", "Ask what's actually free this week. Dropboard scans Binance, Bitget and KuCoin, opens every promising announcement, and reads the official post. Every campaign becomes a card: the verdict, the reward, a live countdown, and the red flags that matter — trading volume requirements, affiliate-only restrictions, region locks."),
 ("03_trap", "Now the trap check. Is that golf giveaway really free? Skip. It's for Binance affiliates generating referral trading volume — the fine print even excludes zero-fee pairs. And every claim is checkable: the exact sentence from the official post, quoted verbatim. Tap the link and verify it yourself in one click."),
 ("04_crowd", "But documents only tell you what a campaign claims. The crowd tells you what it is. Through Monid, Dropboard pulls what X is saying about the campaign, quantifies the negative sentiment, and renders it right into the card. And because Monid prices every call upfront, the cost of the research becomes part of the interface — here, a fifth of a cent."),
 ("05_close", "Dropboard — airdrop intelligence as UI. Built with OpenUI and Monid for Burn The Chat. It's live right now — try it yourself."),
]

async def main():
    for name, text in segs:
        out = f"{name}.mp3"
        tts = edge_tts.Communicate(text, voice="en-US-GuyNeural", rate="+4%")
        await tts.save(out)
        print(name, os.path.getsize(out))

asyncio.run(main())
