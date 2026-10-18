/* Runs the real battle simulation headlessly and dumps a frame as JSON for
   tools/preview.py to draw. The only way to eyeball battle-mode changes from
   a sandbox with no browser.
     node tools/snapshot.js [seconds] > /tmp/snap.json */
const { makeHost } = require("./harness");
const { app } = makeHost();

const W = 1148, H = 760;
const seconds = Number(process.argv[2] || 60);
const b = app.makeBattle(W, H);
const st = b.st;

/* run on, then pick the busiest moment so the preview shows bolts in
   flight and a capital bloom rather than a quiet lull */
let best = null, score = -1;
for (let i = 0; i < seconds * 60; i++) {
  b.step(16.7, 1);
  if (i > 1800 && i % 30 === 0) {
    const sc = st.beams.filter((x) => { const e = (st.t - x.born) / x.life; return e > 0.25 && e < 0.85; }).length * 3
      + st.booms.filter((x) => x.ring && st.t - x.born > 0).length * 8
      + st.tracers.length;
    if (sc > score) {
      score = sc;
      best = {
        W, H, t: st.t,
        fighters: st.fighters.map((f) => [f.side, +f.x.toFixed(1), +f.y.toFixed(1), f.dead > 0 ? 1 : 0]),
        caps: st.caps.map((c) => [c.kind, c.side, +c.x.toFixed(1), +c.y.toFixed(1), c.dead > 0 ? 1 : 0,
          +Math.max(0, Math.min(1, (st.t - c.since) / 2500)).toFixed(3)]),
        beams: st.beams.map((x) => [+x.from.x.toFixed(1), +x.from.y.toFixed(1), +(x.to.x + x.ox).toFixed(1),
          +(x.to.y + x.oy).toFixed(1), +((st.t - x.born) / x.life).toFixed(4), x.side, x.heavy ? 1 : 0]),
        tracers: st.tracers.map((x) => [+x.from.x.toFixed(1), +x.from.y.toFixed(1), +x.to.x.toFixed(1),
          +x.to.y.toFixed(1), +((st.t - x.born) / x.life).toFixed(4), x.side]),
        booms: st.booms.map((x) => [+x.x.toFixed(1), +x.y.toFixed(1), +((st.t - x.born) / x.life).toFixed(4),
          +x.size.toFixed(1), x.ring ? 1 : 0, x.cap || 0.6]),
        sparks: st.sparks.map((x) => [+x.x.toFixed(1), +x.y.toFixed(1), +((st.t - x.born) / x.life).toFixed(4)]),
      };
    }
  }
}
process.stdout.write(JSON.stringify(best));
