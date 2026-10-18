"""Draws the Crest component as a contact sheet, so the faction plates can be
judged without a browser. Shares the SVG path maths with sigilfit.py.

    python3 tools/preview_crest.py out.png
"""
import math
import re
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

import sigilfit as SF

SRC = "src/app.jsx"
FD = "/usr/share/fonts/truetype/google-fonts/"
S, SS = 132, 4          # cell size, supersample


def F(px):
    for n in ("Poppins-SemiBold.ttf", "Poppins-Bold.ttf"):
        try:
            return ImageFont.truetype(FD + n, int(px))
        except Exception:
            pass
    return ImageFont.load_default()


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def bezier(p0, p1, p2, p3, n=16):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]))
    return out


def subpaths(d):
    """Proper polyline subpaths: curves and arcs sampled, not approximated by
    their control points."""
    paths, cur = [], []
    x = y = sx = sy = 0.0
    prev_c2 = None
    for cmd, n in SF.tokens(d):
        up, rel = cmd.upper(), cmd.islower()
        i = 0
        if up == "Z":
            if cur:
                cur.append((sx, sy))
            x, y = sx, sy
            continue
        while i < len(n) or (up == "M" and i == 0):
            if up in "ML":
                if i + 1 >= len(n):
                    break
                nx, ny = (x + n[i], y + n[i + 1]) if rel else (n[i], n[i + 1])
                if up == "M" and i == 0:
                    if len(cur) > 1:
                        paths.append(cur)
                    cur = [(nx, ny)]
                    sx, sy = nx, ny
                else:
                    cur.append((nx, ny))
                x, y = nx, ny
                prev_c2 = None
                i += 2
            elif up in "HV":
                if i >= len(n):
                    break
                if up == "H":
                    x = x + n[i] if rel else n[i]
                else:
                    y = y + n[i] if rel else n[i]
                cur.append((x, y))
                prev_c2 = None
                i += 1
            elif up == "C":
                if i + 5 >= len(n):
                    break
                c = n[i:i + 6]
                pts = [(x + c[0], y + c[1]), (x + c[2], y + c[3]), (x + c[4], y + c[5])] if rel \
                    else [(c[0], c[1]), (c[2], c[3]), (c[4], c[5])]
                cur += bezier((x, y), pts[0], pts[1], pts[2])[1:]
                prev_c2 = pts[1]
                x, y = pts[2]
                i += 6
            elif up == "S":
                if i + 3 >= len(n):
                    break
                c = n[i:i + 4]
                pts = [(x + c[0], y + c[1]), (x + c[2], y + c[3])] if rel else [(c[0], c[1]), (c[2], c[3])]
                c1 = (2 * x - prev_c2[0], 2 * y - prev_c2[1]) if prev_c2 else (x, y)
                cur += bezier((x, y), c1, pts[0], pts[1])[1:]
                prev_c2 = pts[0]
                x, y = pts[1]
                i += 4
            elif up == "A":
                if i + 6 >= len(n):
                    break
                rx, ry, rot, la, sw, ex, ey = n[i:i + 7]
                nx, ny = (x + ex, y + ey) if rel else (ex, ey)
                cur += SF.arc_points(x, y, rx, ry, rot, la, sw, nx, ny)[1:]
                x, y = nx, ny
                prev_c2 = None
                i += 7
            else:
                break
    if len(cur) > 1:
        paths.append(cur)
    return paths


def crest(fid, house, plastic, body, state=None):
    W = S * SS
    img = Image.new("RGB", (W, W), (8, 13, 24))
    cx = cy = W / 2
    PR = SF.HEXR / 100 * W      # plate circumradius
    RR = 48 / 100 * W           # state ring

    def hexpts(r, k=1.0):
        return [(cx + r * k * math.cos(math.radians(a)), cy + r * k * math.sin(math.radians(a)))
                for a in (90, 150, 210, 270, 330, 30)]

    # plate: radial gradient in the faction's house colour, clipped to the hex
    hr = rgb(house)
    lay = Image.new("RGB", (W, W), (0, 0, 0))
    ld = ImageDraw.Draw(lay)
    for i in range(48, 0, -1):
        t = i / 48
        if t < 0.56:
            a = 0.95 - (0.95 - 0.46) * (t / 0.56)
            col = tuple(int(v * a) for v in hr)
        else:
            k = (t - 0.56) / 0.44
            a = 0.46 * (1 - k)
            col = tuple(int(v * a + c2 * k) for v, c2 in zip(hr, (5, 8, 15)))
        r = PR * 1.48 * t
        ld.ellipse([cx - r, cy - r + PR * 0.18, cx + r, cy + r + PR * 0.18], fill=col)
    mask = Image.new("L", (W, W), 0)
    ImageDraw.Draw(mask).polygon(hexpts(PR), fill=255)
    img.paste(lay, (0, 0), mask)

    d = ImageDraw.Draw(img, "RGBA")
    if state == "active":
        d.polygon(hexpts(RR), outline=rgb("#c9a24b") + (255,), width=int(3 / 100 * W))
    elif state == "next":
        hp = hexpts(RR) + [hexpts(RR)[0]]
        for a, b in zip(hp, hp[1:]):                       # dashed
            seg = math.hypot(b[0] - a[0], b[1] - a[1])
            steps = max(1, int(seg / (7 / 100 * W)))
            for k in range(0, steps, 2):
                t0, t1 = k / steps, min(1, (k + 0.6) / steps)
                d.line([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0,
                        a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1],
                       fill=rgb("#c9a24b") + (179,), width=int(2.5 / 100 * W))

    d.polygon(hexpts(PR), outline=rgb(plastic) + (230,), width=int(3.5 / 100 * W))
    d.line(hexpts(PR)[0:3], fill=(255, 255, 255, 46), width=int(1.8 / 100 * W), joint="curve")

    # sigil, scaled exactly as the component does. Filled with the even-odd
    # rule, which XOR-ing each subpath into one mask reproduces exactly.
    k = SF.SCALE * W / 100
    acc = Image.new("L", (W, W), 0)
    for dstr in re.findall(r'd="([^"]+)"', body):
        for sp in subpaths(dstr):
            if len(sp) < 3:
                continue
            m = Image.new("L", (W, W), 0)
            ImageDraw.Draw(m).polygon(
                [(cx + (p[0] - 50) * k, cy + (p[1] - 50) * k) for p in sp], fill=255)
            acc = ImageChops.difference(acc, m)
    sg = Image.new("RGBA", (W, W), (234, 229, 214, 0))
    sg.putalpha(acc.point(lambda v: 245 if v > 127 else 0))

    img = Image.alpha_composite(img.convert("RGBA"), sg).convert("RGB")
    return img.resize((S, S), Image.LANCZOS)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "crests.png"
    src = open(SRC, encoding="utf-8").read()
    blk = src[src.index("const SIGILS = {"):src.index("function Sigil(")]
    bodies = dict(re.findall(r"\n  ([a-z0-9]+):\s*(<path\b[^\n]*?/>),", blk))
    fac = re.findall(r'\{ id: "([a-z0-9]+)", name: "[^"]*", short: "([^"]*)", exp: "[a-z]+", c: "(#[0-9a-f]{6})" \}', src)
    plastic = re.findall(r'\{ id: "[a-z]+", name: "[A-Z][a-z]+", hex: "(#[0-9a-f]{6})" \}', src)
    if not plastic:
        plastic = ["#d8483c", "#3e8ad8", "#3fa96c", "#dfbe3c", "#9a62d6", "#7e8797", "#e08b3c", "#de79ae"]

    COLS = 6
    rows = (len(fac) + COLS - 1) // COLS
    sheet = Image.new("RGB", (COLS * (S + 10) + 10, rows * (S + 26) + 10), (10, 15, 26))
    sd = ImageDraw.Draw(sheet)
    for i, (fid, short, house) in enumerate(fac):
        st = "active" if i % 7 == 0 else ("next" if i % 7 == 1 else None)
        im = crest(fid, house, plastic[i % len(plastic)], bodies[fid], st)
        x, y = (i % COLS) * (S + 10) + 10, (i // COLS) * (S + 26) + 8
        sheet.paste(im, (x, y))
        sd.text((x + S / 2, y + S + 9), short, font=F(12), fill=(180, 190, 210), anchor="mm")
    sheet.save(out)
    print(f"wrote {out} {sheet.size}  ({len(fac)} crests)")


main()
