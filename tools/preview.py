"""Draws a battle snapshot with the same rules as the canvas code, over the
round-8 sky, with a representative UI panel on top. Lets battle-mode changes
be judged without a browser.

    node tools/snapshot.js > /tmp/snap.json
    python3 tools/preview.py /tmp/snap.json out.png
"""
import json, math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont

SNAP = json.load(open(sys.argv[1]))
OUT = sys.argv[2] if len(sys.argv) > 2 else "battle_preview.png"
W, H = SNAP["W"], SNAP["H"]
FD = "/usr/share/fonts/truetype/google-fonts/"


def F(px):
    for n in ("Poppins-SemiBold.ttf", "Poppins-Bold.ttf"):
        try:
            return ImageFont.truetype(FD + n, int(px))
        except Exception:
            pass
    return ImageFont.load_default()


def sky(heat):
    img = Image.new("RGB", (W, H), (4, 6, 13))
    cx, cy, R = W / 2, H * 0.46, math.hypot(W, H) / 2

    def blob(base, x, y, r, rgb, a):
        lay = Image.new("RGB", (W, H), (0, 0, 0))
        d = ImageDraw.Draw(lay)
        for i in range(30, 0, -1):
            t = i / 30
            al = a * (1 - t) ** 1.5
            d.ellipse([x - r * t, y - r * t, x + r * t, y + r * t],
                      fill=tuple(int(min(255, v * al)) for v in rgb))
        return ImageChops.add(base, lay.filter(ImageFilter.GaussianBlur(30)))

    for dx, dy, r, rgb, a in [(0, 0, .42, (201, 162, 75), .16), (-.34, -.26, .55, (96, 64, 140), .15),
                              (.38, .3, .5, (28, 104, 120), .13), (.2, -.44, .4, (150, 60, 70), .07)]:
        img = blob(img, cx + R * dx, cy + R * dy, R * r, rgb, a)
    for dx, dy, r, rgb, a in [(0, 0, .46, (214, 120, 52), .2), (0, 0, .2, (236, 186, 96), .16),
                              (-.3, .24, .5, (150, 44, 52), .13), (.36, -.3, .44, (186, 72, 44), .11)]:
        img = blob(img, cx + R * dx, cy + R * dy, R * r, rgb, a * heat)
    d = ImageDraw.Draw(img)
    random.seed(3)
    for _ in range(300):
        x, y = random.uniform(0, W), random.uniform(0, H)
        a = random.uniform(.2, .8)
        d.point((x, y), fill=tuple(int(v * a) for v in (214, 226, 246)))
    return img


def grad_line(g, x0, y0, x1, y1, rgb, a_tail, a_head, width, steps=18):
    """A tapered bolt, approximated by stacked segments."""
    for i in range(steps):
        t0, t1 = i / steps, (i + 1) / steps
        a = a_tail + (a_head - a_tail) * t1
        g.line([x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0,
                x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1],
               fill=tuple(int(v * a) for v in rgb), width=int(round(width)))


def battle(img, bm=1.0):
    over = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(over, "RGBA")
    add = Image.new("RGB", (W, H), (0, 0, 0))
    g = ImageDraw.Draw(add)

    def halo(x, y, rx, ry, rgb, a):
        for i in range(10, 0, -1):
            t = i / 10
            k = (0.9 if t < .28 else .34 * (1 - (t - .28) / .72)) * a
            g.ellipse([x - rx * t, y - ry * t, x + rx * t, y + ry * t],
                      fill=tuple(int(v * k) for v in rgb))

    # bolts: a short travelling slug, tail to head
    for x1, y1, x2, y2, e, side, heavy in SNAP["beams"]:
        if e < 0 or e > 1:
            continue
        dx, dy = x2 - x1, y2 - y1
        m = math.hypot(dx, dy) or 1
        hx, hy = x1 + dx * e, y1 + dy * e
        ln = min(86 if heavy else 58, m * 0.2)
        tx, ty = hx - dx / m * ln, hy - dy / m * ln
        env = min(1, e * 7) * min(1, (1 - e) * 6) * bm
        if env <= .01:
            continue
        glow = (255, 170, 110) if side else (150, 205, 255)
        core = (255, 226, 196) if side else (216, 238, 255)
        grad_line(g, tx, ty, hx, hy, glow, 0, .2 * env, 4.5 if heavy else 3)
        grad_line(g, tx, ty, hx, hy, core, 0, .6 * env, 1.5 if heavy else 1)

    for kind, side, x, y, dead, fade in SNAP["caps"]:
        if dead or fade < .01:
            continue
        rgb = (255, 176, 104) if side else (150, 205, 255)
        core = (248, 214, 168) if side else (206, 228, 252)
        if kind == "sun":
            halo(x, y, 12, 12, rgb, .55 * fade)
            g.ellipse([x - 1.8, y - 1.8, x + 1.8, y + 1.8], fill=tuple(int(v * .95 * fade) for v in core))
            g.ellipse([x - 9, y - 3.4, x + 9, y + 3.4], outline=tuple(int(v * .16 * fade) for v in core))
        else:
            halo(x, y, 11, 4.5, rgb, .5 * fade)
            g.line([x - 3.5, y, x + 3.5, y], fill=tuple(int(v * .85 * fade) for v in core), width=1)

    for side, x, y, dead in SNAP["fighters"]:
        if dead:
            continue
        col = (238, 196, 140) if side else (184, 214, 246)
        d.rectangle([x, y, x + 1.5, y + 1.5], fill=col + (int(255 * .62 * bm),))

    for fx, fy, gx, gy, e, side in SNAP["tracers"]:
        if e < 0 or e > 1:
            continue
        dx, dy = gx - fx, gy - fy
        m = math.hypot(dx, dy) or 1
        hx, hy = fx + dx * e, fy + dy * e
        ln = min(12, m * .25)
        col = (255, 186, 120) if side else (150, 205, 255)
        d.line([hx - dx / m * ln, hy - dy / m * ln, hx, hy],
               fill=col + (int(255 * .6 * math.sin(math.pi * e) * bm),), width=1)

    img = Image.alpha_composite(img.convert("RGBA"), over).convert("RGB")

    for x, y, e, size, ring, cap in SNAP["booms"]:
        if e < 0 or e >= 1:
            continue
        sz = size * (.45 + 1.45 * e ** .35)
        a = min(cap, (1 - e) ** 1.8 * .95) * bm
        for i in range(14, 0, -1):
            t = i / 14
            c, k = ((255, 236, 196), 1) if t < .4 else ((255, 168, 92), .5 * (1 - (t - .4) / .6))
            g.ellipse([x - sz * t, y - sz * t, x + sz * t, y + sz * t],
                      fill=tuple(int(v * k * a) for v in c))
        if ring:
            rr = size * (.6 + 2.6 * e)
            g.ellipse([x - rr, y - rr, x + rr, y + rr],
                      outline=tuple(int(v * (1 - e) * .32 * bm) for v in (255, 214, 168)), width=1)

    for x, y, e in SNAP["sparks"]:
        if 0 <= e < 1:
            g.point((x, y), fill=(int(255 * (1 - e) * .7), int((214 - 50 * e) * (1 - e) * .7),
                                  int((160 - 80 * e) * (1 - e) * .7)))
    return ImageChops.add(img, add)


def ui(img, label):
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([0, 0, W, 58], fill=(6, 10, 19, 219))
    d.text((18, 20), "R3  ACTION", font=F(15), fill=(234, 229, 214))
    d.rounded_rectangle([250, 14, 346, 44], 8, outline=(217, 122, 106, 153), fill=(217, 122, 106, 36))
    d.text((270, 21), "BATTLE", font=F(11), fill=(240, 180, 166))
    d.rounded_rectangle([W / 2 - 155, H * .52 - 110, W / 2 + 155, H * .52 + 110], 14,
                        fill=(22, 35, 60, 242), outline=(201, 162, 75))
    d.text((W / 2, H * .52 - 30), "NAALU", font=F(24), fill=(234, 229, 214), anchor="mm")
    d.text((W / 2, H * .52 + 20), "01:19", font=F(30), fill=(233, 209, 145), anchor="mm")
    d.rectangle([0, H - 96, W, H], fill=(6, 10, 19, 230))
    d.rounded_rectangle([16, H - 80, 210, H - 18], 9, fill=(224, 139, 60))
    d.text((113, H - 49), "2  DIPLOMACY", font=F(15), fill=(11, 13, 18), anchor="mm")
    d.rounded_rectangle([226, H - 80, W - 190, H - 18], 9, fill=(142, 153, 173))
    d.text(((226 + W - 190) / 2, H - 49), "TACTICAL OR COMPONENT", font=F(15), fill=(16, 20, 28), anchor="mm")
    d.text((14, H - 112), label, font=F(13), fill=(139, 147, 167))
    return img


calm = ui(sky(1.0).convert("RGB"), "battle off")
war = ui(battle(sky(0.85)), "battle on")
sheet = Image.new("RGB", (W, H * 2 + 10), (40, 30, 20))
sheet.paste(calm, (0, 0))
sheet.paste(war, (0, H + 10))
sheet.save(OUT)

import numpy as np
for name, im in (("battle off", sky(1.0)), ("battle on", battle(sky(0.85)))):
    gl = np.asarray(im.convert("L"), dtype=float)
    tiles = gl[:H // 20 * 20, :W // 20 * 20].reshape(H // 20, 20, W // 20, 20).mean(axis=(1, 3))
    print(f"  {name:11} sky mean {gl.mean():5.1f}   brightest 20px tile {tiles.max():6.1f}")
print(f"wrote {OUT}")
