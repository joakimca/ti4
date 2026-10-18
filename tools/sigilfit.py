"""Checks every faction sigil fits inside the Crest's hex plate.

A glyph poking through the plate edge is the one way the crest can look
broken, and it is invisible in a headless test suite otherwise. Parses the
SVG path data properly, including relative and shorthand curve commands.

    python3 tools/sigilfit.py          report
    python3 tools/sigilfit.py --strict exit 1 if anything overflows
"""
import math
import re
import sys

SRC = "src/app.jsx"
SCALE = 0.56     # Crest: translate(50 50) scale(SCALE) translate(-50 -50)
STROKE = 0       # sigils are filled silhouettes; nothing extends past the path
HEXR = 40       # Crest plate circumradius
COUNT = 30      # every faction has one, and a parse that finds fewer is a bug


def arc_points(x0, y0, rx, ry, rot_deg, large, sweep, x1, y1, n=28):
    """Sample an SVG elliptical arc. Endpoint -> centre parameterisation,
    per the SVG spec's implementation notes."""
    if rx == 0 or ry == 0 or (x0 == x1 and y0 == y1):
        return [(x0, y0), (x1, y1)]
    rx, ry = abs(rx), abs(ry)
    phi = math.radians(rot_deg)
    cs, sn = math.cos(phi), math.sin(phi)
    dx2, dy2 = (x0 - x1) / 2, (y0 - y1) / 2
    x1p, y1p = cs * dx2 + sn * dy2, -sn * dx2 + cs * dy2
    lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry)
    if lam > 1:                       # radii too small: scale them up, per spec
        s = math.sqrt(lam)
        rx, ry = rx * s, ry * s
    num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
    den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    co = math.sqrt(max(0.0, num / den)) if den else 0.0
    if large == sweep:
        co = -co
    cxp, cyp = co * rx * y1p / ry, -co * ry * x1p / rx
    cx = cs * cxp - sn * cyp + (x0 + x1) / 2
    cy = sn * cxp + cs * cyp + (y0 + y1) / 2

    def ang(ux, uy, vx, vy):
        d = math.hypot(ux, uy) * math.hypot(vx, vy)
        if d == 0:
            return 0.0
        c = max(-1.0, min(1.0, (ux * vx + uy * vy) / d))
        a = math.acos(c)
        return -a if ux * vy - uy * vx < 0 else a

    t0 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
    dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
    if not sweep and dt > 0:
        dt -= 2 * math.pi
    elif sweep and dt < 0:
        dt += 2 * math.pi
    out = []
    for k in range(n + 1):
        t = t0 + dt * k / n
        out.append((cs * rx * math.cos(t) - sn * ry * math.sin(t) + cx,
                    sn * rx * math.cos(t) + cs * ry * math.sin(t) + cy))
    return out


def tokens(d):
    """(command, [numbers]) pairs."""
    out = []
    for cmd, args in re.findall(r"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)", d):
        nums = [float(n) for n in re.findall(r"-?\d*\.?\d+(?:e-?\d+)?", args)]
        out.append((cmd, nums))
    return out


def path_points(d):
    """Every on-curve point and control point. Control points overstate the
    true bounding box slightly, which is the safe direction for a fit test."""
    pts = []
    x = y = 0.0
    sx = sy = 0.0
    for cmd, n in tokens(d):
        up = cmd.upper()
        rel = cmd.islower()
        i = 0
        if up == "Z":
            x, y = sx, sy
            continue
        while True:
            if up == "M" or up == "L":
                if i + 1 >= len(n):
                    break
                nx, ny = n[i], n[i + 1]
                x, y = (x + nx, y + ny) if rel else (nx, ny)
                if up == "M" and i == 0:
                    sx, sy = x, y
                pts.append((x, y))
                i += 2
            elif up == "H":
                if i >= len(n):
                    break
                x = x + n[i] if rel else n[i]
                pts.append((x, y))
                i += 1
            elif up == "V":
                if i >= len(n):
                    break
                y = y + n[i] if rel else n[i]
                pts.append((x, y))
                i += 1
            elif up == "C":
                if i + 5 >= len(n):
                    break
                c = n[i:i + 6]
                if rel:
                    abs_pts = [(x + c[0], y + c[1]), (x + c[2], y + c[3]), (x + c[4], y + c[5])]
                else:
                    abs_pts = [(c[0], c[1]), (c[2], c[3]), (c[4], c[5])]
                pts += abs_pts
                x, y = abs_pts[-1]
                i += 6
            elif up == "S" or up == "Q":
                if i + 3 >= len(n):
                    break
                c = n[i:i + 4]
                if rel:
                    abs_pts = [(x + c[0], y + c[1]), (x + c[2], y + c[3])]
                else:
                    abs_pts = [(c[0], c[1]), (c[2], c[3])]
                pts += abs_pts
                x, y = abs_pts[-1]
                i += 4
            elif up == "A":
                if i + 6 >= len(n):
                    break
                rx, ry, rot, la, sw, ex, ey = n[i:i + 7]
                nx, ny = (x + ex, y + ey) if rel else (ex, ey)
                pts += arc_points(x, y, rx, ry, rot, la, sw, nx, ny)
                x, y = nx, ny
                i += 7
            else:
                break
            if i >= len(n):
                break
    return pts


def glyph_points(body):
    pts = []
    for d in re.findall(r'<path d="([^"]+)"', body):
        pts += path_points(d)
    for c in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"', body):
        cx, cy, r = map(float, c)
        pts += [(cx - r, cy - r), (cx + r, cy + r)]
    for e in re.findall(r'<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"', body):
        cx, cy, rx, ry = map(float, e)
        rr = max(rx, ry)   # some are rotated, so use the larger radius both ways
        pts += [(cx - rr, cy - rr), (cx + rr, cy + rr)]
    for r_ in re.findall(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"', body):
        rx, ry, w, h = map(float, r_)
        pts += [(rx, ry), (rx + w, ry + h)]
    return pts


def inside_hex(px, py, r):
    """Pointy-top hexagon: rotate into flat-top space and test."""
    x, y = abs(py), abs(px)          # swap: pointy-top
    return y <= r * math.sqrt(3) / 2 and x * math.sqrt(3) + y <= r * math.sqrt(3)


def main():
    src = open(SRC, encoding="utf-8").read()
    blk = src[src.index("const SIGILS = {"):src.index("function Sigil(")]
    entries = re.findall(r"\n  ([a-z0-9]+):\s*(<path\b[^\n]*?/>),", blk)
    if len(entries) != COUNT:
        print(f"parsed {len(entries)} sigils, expected {COUNT} -- the SIGILS format changed")
        sys.exit(1)
    half = STROKE * SCALE / 2
    rows = []
    for fid, body in entries:
        worst = 0.0
        for px, py in glyph_points(body):
            sx, sy = (px - 50) * SCALE, (py - 50) * SCALE
            # how far this point is past the hex edge, stroke included
            lo, hi = 0.0, 2.0
            for _ in range(40):
                mid = (lo + hi) / 2
                if inside_hex(sx / mid if mid else 0, sy / mid if mid else 0, HEXR - half):
                    hi = mid
                else:
                    lo = mid
            worst = max(worst, lo)
        rows.append((worst, fid))
    rows.sort(reverse=True)
    bad = [r for r in rows if r[0] > 1.0]
    print(f"{len(entries)} sigils, scale {SCALE}, stroke {STROKE}, hex r{HEXR}")
    for w, fid in rows[:5]:
        print(f"  {fid:<12} fills {w * 100:5.1f}% of the plate" + ("   OVERFLOWS" if w > 1 else ""))
    if bad:
        print(f"\n{len(bad)} sigil(s) overflow the plate: {', '.join(f for _, f in bad)}")
        print(f"max safe scale would be {SCALE / max(w for w, _ in bad):.3f}")
    else:
        print(f"\nall fit; tightest uses {rows[0][0] * 100:.0f}% of the plate")
    if "--strict" in sys.argv and bad:
        sys.exit(1)


main()
