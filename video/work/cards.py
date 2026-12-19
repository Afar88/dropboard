from PIL import Image, ImageDraw, ImageFont
import os

OUT_W, OUT_H = 2560, 1920
BG = (11, 13, 16)
GREEN = (34, 197, 94)
WHITE = (240, 244, 248)
MUTED = (148, 163, 184)
YELLOW = (240, 185, 11)

def font(sz, bold=True):
    p = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    return ImageFont.truetype(p, sz) if os.path.exists(p) else ImageFont.load_default()

def wrap(draw, text, fnt, width):
    words = text.split(); lines = []; cur = ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=fnt) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def card(fname, lines_spec):
    im = Image.new('RGB', (OUT_W, OUT_H), BG)
    d = ImageDraw.Draw(im)
    total_h = sum(len(wrap(d, t, font(sz), OUT_W - 320)) * (sz + 22) + gap for t, sz, _, gap in lines_spec)
    y = (OUT_H - total_h) // 2
    for text, sz, color, gap in lines_spec:
        fnt = font(sz)
        for line in wrap(d, text, fnt, OUT_W - 320):
            w = d.textlength(line, font=fnt)
            d.text(((OUT_W - w) / 2, y), line, font=fnt, fill=color)
            y += sz + 22
        y += gap
    im.save(fname)
    print(fname)

# hook card
card('card_hook.png', [
    ("DROPBOARD", 150, WHITE, 30),
    ("airdrop intelligence as UI", 64, GREEN, 60),
    ("never a wall of text", 44, MUTED, 0),
])

# close card
card('card_close.png', [
    ("Dropboard", 110, WHITE, 20),
    ("built with OpenUI + Monid", 54, GREEN, 30),
    ("live now — dropboard-inky.vercel.app", 44, MUTED, 30),
    ("Burn The Chat buildathon", 40, YELLOW, 0),
])
