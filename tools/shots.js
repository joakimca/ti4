/* Walks the built index.html through every screen in a real Chrome and saves
 * screenshots, so look and motion can be judged without an iPad.
 *
 *   node tools/shots.js                  landscape iPad, all screens
 *   node tools/shots.js --out /tmp/s     somewhere else
 *   node tools/shots.js --portrait
 *   node tools/shots.js --phone          an iPhone held upright
 *   node tools/shots.js --draft          just home and the draft
 *   node tools/shots.js --game           just the game, setup to archive
 *
 * Animations are real, so the script waits them out where it matters. The
 * two halves share nothing, so they run side by side.
 * Console errors are printed at the end: a clean run prints none.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => (has(f) ? argv[argv.indexOf(f) + 1] : d);
const OUT = val("--out", "/tmp/ti4-shots");
const URL = "file://" + path.join(path.resolve(__dirname, ".."), "index.html");
const [width, height] = has("--phone") ? [393, 852] : has("--portrait") ? [820, 1180] : [1180, 820];
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const errors = [];
  const session = async (walk) => {
    const pg = await b.newPage({ viewport: { width, height }, deviceScaleFactor: +val("--scale", 1), hasTouch: true });
    pg.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    pg.on("pageerror", (e) => errors.push(String(e)));
    const wait = (ms) => pg.waitForTimeout(ms);
    const btn = (name, exact = false) => pg.getByRole("button", { name, exact }).first();
    const tap = async (name, ms = 700, exact = false) => { await btn(name, exact).click(); await wait(ms); };
    const shot = async (name, ms = 0) => {
      if (ms) await wait(ms);
      await pg.screenshot({ path: path.join(OUT, name + ".png") });
      console.log("shot", name);
    };
    /* A clock the walk can hurry along: the dial takes over four seconds a
       spin, and only the first is worth watching. */
    await pg.addInitScript(() => {
      const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
      let k = 1, base = 0, at = 0;
      const virt = () => base + (real() - at) * k;
      performance.now = virt;
      window.requestAnimationFrame = (cb) => raf(() => cb(virt()));
      window.__speed = (n) => { base = virt(); at = real(); k = n; };
    });
    await pg.goto(URL);
    await wait(1400);
    await walk({ pg, wait, btn, tap, shot });
    await pg.close();
  };

  const draft = async ({ pg, wait, btn, tap, shot }) => {
    await shot("01-home", 600);
    await btn("Browse all 30 factions").click();
    await shot("01b-codex", 1200);
    await btn("The Naaz-Rokha Alliance").click();
    await shot("01c-codex-card", 1100);
    await pg.mouse.click(20, 40);
    await wait(500);
    await pg.keyboard.press("Escape");
    await wait(600);

    await tap("Faction draft");
    await shot("02-draft-setup");
    await tap("Begin draft", 900);
    await shot("03-draft-dial");
    for (let i = 0; i < 40; i++) {
      if (!(await btn("Spin for").count())) break;
      await btn("Spin for").click();
      if (i === 0) {
        await shot("04-draft-spinning", 1300);
        await wait(3600);
        await shot("05-draft-reveal", 200);
        await shot("06-draft-reveal-settled", 1400);
        await pg.evaluate(() => window.__speed(12));
      } else await pg.getByRole("button", { name: /^(Continue|Reveal results)$/ }).first().waitFor();
      if (await btn("Continue").count()) await btn("Continue").click();
      else if (await btn("Reveal results").count()) await btn("Reveal results").click();
      await wait(i === 0 ? 900 : 450);
      if (i === 0) await shot("07-draft-after-first");
    }
    await pg.evaluate(() => window.__speed(1));
    await shot("08-draft-results", 1500);
    const picks = pg.locator("[data-pick]");
    if (await picks.count()) {
      await picks.nth(0).click();
      await shot("09-draft-results-picked", 1000);
    }
  };

  const game = async ({ pg, wait, btn, tap, shot }) => {
    await tap("New game", 900);
    await shot("10-setup");
    await tap("Randomise", 800);
    await shot("11-setup-filled");
    await tap("Begin round 1", 4800);
    await shot("12-strategy");
    for (let i = 0; i < 12; i++) {
      const av = btn("Available");
      if (!(await av.count())) break;
      await av.click();
      await wait(350);
    }
    await shot("13-strategy-done", 500);
    await tap("Start action phase", 2100);
    await shot("14a-action-curtain");
    await shot("14-action", 3300);
    await tap("Tactical or component", 250);
    await shot("15-action-handoff");
    await shot("15b-action-next", 900);
    await tap("Menu", 700, true);
    await shot("16-menu");
    await tap("Close", 700, true);

    /* play every strategy card, then pass everyone out of the round */
    for (let i = 0; i < 40; i++) {
      if (await btn("Go to status phase").count() || await btn("Status phase", true).count()) break;
      const card = pg.locator("[data-play]:not([disabled])").first();
      if (await card.count()) {
        const n = await card.getAttribute("data-play");
        await card.click();
        if (i === 0) await shot("15c-card-played", 420);
        if (n === "3") { await wait(500); await shot("15d-politics", 600); await tap("Decide later", 300); }
      } else await btn("Pass", true).click();
      await wait(520);
    }
    await shot("15e-all-passed", 700);
    await (await btn("Go to status phase").count() ? btn("Go to status phase") : btn("Status phase", true)).click();
    await wait(4800);
    await btn("Score 1 public").click();
    await btn("Reveal the next").click();
    for (const [who, n] of [[0, 3], [1, 1], [2, 2]]) for (let k = 0; k < n; k++) await pg.getByRole("button", { name: "increase" }).nth(who).click();
    await shot("15f-status", 900);
    await tap("End status phase", 700);
    await shot("15g-mecatol");
    await tap("Yes, it has been taken", 4800);
    for (let k = 0; k < 2; k++) await pg.getByRole("button", { name: "five more influence" }).nth(k).click();
    await shot("15h-agenda", 700);
    await tap("Start round 2", 4800);
    await shot("15i-round2");
    await tap("Menu", 700, true);
    await tap("End game and record it", 300);
    await shot("17-summary-early", 600);
    await shot("18-summary", 2600);
    await pg.mouse.move(width / 2, height / 2);
    await pg.mouse.wheel(0, 900);
    await shot("19-summary-lower", 900);
    await tap("Open archive", 1200);
    await shot("20-archive", 600);
  };

  const parts = has("--draft") ? [draft] : has("--game") ? [game] : [draft, game];
  await Promise.all(parts.map(session));

  console.log("errors:", errors.length);
  errors.slice(0, 20).forEach((e) => console.log("  ", e));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
