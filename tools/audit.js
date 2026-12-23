/* Measures the built page in real Chrome, on a phone and on an iPad both ways
 * up: does anything run off the side, does any phase need to scroll on an
 * iPad, and can a finger hit every button?
 * touch.js can only see sizes written into a style; this one hit-tests the
 * rendered page, so a padded button or a grown hit area counts for what it is.
 *
 *   node tools/audit.js
 */
const path = require("path");
const { chromium } = require("playwright");

const URL = "file://" + path.join(path.resolve(__dirname, ".."), "index.html");
/* The last two are what an 11" iPad has left once the status bar and the home
   indicator have taken theirs, and what the smallest iPad has. */
const DEVICES = [["iPhone", 393, 852, 4], ["iPad upright", 820, 1130, 8], ["iPad", 1180, 770, 4], ["iPad, full table", 1180, 770, 8], ["iPad mini, full table", 1133, 694, 8]];

/* On an iPad the table never scrolls: how far does this screen overrun? */
const overrun = () => Math.max(0, ...[...document.querySelectorAll(".ti4-phase .ti4-scroll, .ti4-phase")].map((e) => e.scrollHeight - e.clientHeight));

/* Runs in the page. A button passes if its tappable extent through its own
   centre is at least 44px each way (40 across, for a letter-sized key). */
const measure = () => {
  const out = [];
  const W = innerWidth, H = innerHeight;
  for (const b of document.querySelectorAll("button")) {
    const r = b.getBoundingClientRect();
    if (!r.width || b.disabled) continue;
    const label = (b.getAttribute("aria-label") || b.innerText || "?").replace(/\s+/g, " ").slice(0, 28);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cx > W || r.right > W + 1 || r.left < -1) {
      let scrolls = false;
      for (let p = b.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1 && p.dataset.page == null) { scrolls = true; break; }
      out.push(`off the side${scrolls ? " (in a scroller)" : ""}: ${label}`);
      continue;
    }
    if (cy < 24 || cy > H - 24) continue;            // scrolled away, not a fault
    const hits = (x, y) => { const e = document.elementFromPoint(x, y); return e && (e === b || b.contains(e)); };
    if (!hits(cx, cy)) continue;                     // under a modal
    let up = 0, dn = 0, lf = 0, rt = 0;
    while (up < 40 && hits(cx, cy - up - 1)) up++;
    while (dn < 40 && hits(cx, cy + dn + 1)) dn++;
    while (lf < 40 && hits(cx - lf - 1, cy)) lf++;
    while (rt < 40 && hits(cx + rt + 1, cy)) rt++;
    if (up + dn + 1 < 43.5 || lf + rt + 1 < 39.5) out.push(`small ${lf + rt + 1}x${up + dn + 1}: ${label}`);
  }
  /* text cut by its own box without an ellipsis to say so */
  for (const e of document.querySelectorAll(".ti4-root button, .ti4-root span, .ti4-root div")) {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const r = e.getBoundingClientRect();
    if (r.width && r.top < H && r.bottom > 0 && r.right > W + 2 && getComputedStyle(e).position !== "fixed") {
      let hidden = false;
      for (let p = e.parentElement; p; p = p.parentElement) if (/marquee/.test(p.className) || p.getAttribute("aria-label") === "Scores") hidden = true;
      if (!hidden) out.push(`text off the side: ${e.innerText.slice(0, 28)}`);
    }
  }
  return [...new Set(out)];
};

(async () => {
  const b = await chromium.launch();
  let bad = 0;
  await Promise.all(DEVICES.map(async ([name, width, height, seats]) => {
    const pg = await b.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    const found = [];
    pg.setDefaultTimeout(5000);
    pg.on("pageerror", (e) => found.push(`error: ${e.message}`));
    const wait = (ms) => pg.waitForTimeout(ms);
    const btn = (n, exact) => pg.getByRole("button", { name: n, exact }).first();
    /* a panel still growing into place measures a pixel or two short */
    const settle = () => pg.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime < 5000).map((a) => a.finished.catch(() => 0))),
      new Promise((r) => setTimeout(r, 3000)),
    ]).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))));
    const check = async (screen) => { await wait(350); await settle(); for (const f of await pg.evaluate(measure)) found.push(`${screen}: ${f}`); };
    const fits = async (screen) => { await check(screen); const o = await pg.evaluate(overrun); if (width >= 640 && o > 1) found.push(`${screen}: scrolls by ${o}px`); };
    const tap = async (n, exact) => { await btn(n, exact).click(); await wait(250); };
    await pg.goto(URL);
    await wait(1500);
    await check("home");
    await tap("Faction draft"); await check("draft setup");
    await tap("Bans"); await check("bans");
    await tap("Begin draft"); await check("dial");
    await tap("Menu"); await wait(200);
    await tap("New game"); await tap("8", true); await tap("Randomise"); await check("setup, 8 seats");
    await tap(String(seats), true); await tap("Randomise");
    await tap("Begin round 1"); await fits("strategy");
    for (let i = 0; i < 8; i++) await btn("Available").click();
    await fits("strategy, resolved");
    await tap("Start action phase"); await fits("action");
    await btn("Scores", true).click(); await check("scores"); await tap("Close", true);
    await btn("Menu", true).click(); await check("menu");
    await tap("Options", true); await check("options"); await tap("Close", true);
    for (let i = 0; i < 30; i++) {
      if (await btn("Go to status phase").count() || await btn("Status phase", true).count()) break;
      const card = pg.locator("[data-play]:not([disabled])").first();
      if (await card.count()) { const n = await card.getAttribute("data-play"); await card.click(); if (n === "3") { await check("politics"); await tap("Decide later"); } }
      else await btn("Pass", true).click();
      await wait(470);
    }
    await (await btn("Go to status phase").count() ? btn("Go to status phase") : btn("Status phase", true)).click();
    await fits("status");
    await tap("End status phase"); await tap("Yes, it has been taken"); await fits("agenda");
    await btn("Menu", true).click(); await wait(200); await tap("Game", true); await tap("End game and record it"); await check("summary");
    await tap("Open archive"); await check("archive");
    console.log(`${found.length ? "FAIL" : "PASS"} ${name} ${width}x${height}`);
    found.forEach((f) => console.log("   ", f));
    bad += found.length;
  }));
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
