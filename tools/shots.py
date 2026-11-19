"""Walks the built index.html through every screen in a real Chrome and saves
screenshots, so look and motion can be judged without an iPad.

    python3 tools/shots.py                 # landscape iPad, all screens
    python3 tools/shots.py --out /tmp/s    # somewhere else
    python3 tools/shots.py --portrait

Needs Playwright and a Chrome binary; the sandbox has both. Animations are
real, so the script waits them out where it matters. Console errors are
printed at the end: a clean run prints none.
"""
import argparse
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ap = argparse.ArgumentParser()
ap.add_argument("--out", default="/tmp/ti4-shots")
ap.add_argument("--portrait", action="store_true")
ap.add_argument("--only", default="")
ap.add_argument("--scale", type=float, default=1)
args = ap.parse_args()
os.makedirs(args.out, exist_ok=True)

W, H = (820, 1180) if args.portrait else (1180, 820)
errors = []


def chrome():
    for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(p):
            return p
    return None


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome(), args=["--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=args.scale, has_touch=True)
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto("file://" + os.path.join(ROOT, "index.html"))
    pg.wait_for_timeout(1400)

    def shot(name, wait=0):
        if args.only and args.only not in name:
            return
        if wait:
            pg.wait_for_timeout(wait)
        pg.screenshot(path=os.path.join(args.out, name + ".png"))
        print("shot", name)

    def tap(text, wait=700, exact=False):
        loc = pg.get_by_role("button", name=text, exact=exact).first
        loc.click()
        pg.wait_for_timeout(wait)

    shot("01-home", 600)
    if not args.only or "codex" in args.only:
        pg.get_by_role("button", name="Browse all 30 factions").click()
        shot("01b-codex", 1200)
        pg.get_by_role("button", name="The Naaz-Rokha Alliance").click()
        shot("01c-codex-card", 1100)
        pg.mouse.click(40, 40)
        pg.wait_for_timeout(500)
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(600)

    # ---- draft ----
    tap("Faction draft")
    shot("02-draft-setup")
    tap("Begin draft", 900)
    shot("03-draft-dial")
    for i in range(8):
        btn = pg.get_by_role("button", name="Spin for").first
        if not btn.count():
            break
        btn.click()
        if i == 0:
            shot("04-draft-spinning", 1300)
            pg.wait_for_timeout(3600)
        else:
            pg.wait_for_timeout(5000)
        if i == 0:
            shot("05-draft-reveal", 200)
            shot("06-draft-reveal-settled", 1400)
        cont = pg.get_by_role("button", name="Continue").first
        if cont.count():
            cont.click()
        else:
            pg.get_by_role("button", name="Reveal results").first.click()
        pg.wait_for_timeout(900)
        if i == 0:
            shot("07-draft-after-first")
    # finish the draft quickly
    for _ in range(40):
        btn = pg.get_by_role("button", name="Spin for").first
        if not btn.count():
            break
        btn.click()
        pg.wait_for_timeout(5200)
        nxt = pg.get_by_role("button", name="Continue").first
        if nxt.count():
            nxt.click()
        else:
            r = pg.get_by_role("button", name="Reveal results").first
            if r.count():
                r.click()
        pg.wait_for_timeout(900)
    shot("08-draft-results", 800)
    picks = pg.locator("[data-pick]")
    if picks.count():
        picks.nth(0).click()
        pg.wait_for_timeout(300)
        shot("09-draft-results-picked", 700)

    # ---- game ----
    pg.goto("file://" + os.path.join(ROOT, "index.html"))
    pg.wait_for_timeout(1200)
    tap("New game", 900)
    shot("10-setup")
    tap("Randomise", 500)
    shot("11-setup-filled", 300)
    tap("Begin round 1", 1600)
    shot("12-strategy")
    for _ in range(12):
        av = pg.get_by_role("button", name="Available").first
        if not av.count():
            break
        av.click()
        pg.wait_for_timeout(350)
    shot("13-strategy-done", 500)
    tap("Start action phase", 400)
    shot("14a-action-curtain")
    shot("14-action", 2200)
    tap("Tactical or component", 250)
    shot("15-action-handoff")
    shot("15b-action-next", 900)
    pg.get_by_role("button", name="Menu", exact=True).click()
    pg.wait_for_timeout(700)
    shot("16-menu")
    tap("End game and record it", 300)
    shot("17-summary-early", 600)
    shot("18-summary", 2600)
    pg.mouse.wheel(0, 900)
    shot("19-summary-lower", 900)
    tap("Open archive", 1200)
    shot("20-archive", 600)
    print("errors:", len(errors))
    for e in errors[:20]:
        print("  ", e)
    b.close()
