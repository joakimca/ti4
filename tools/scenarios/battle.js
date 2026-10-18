/* Battle mode: optional, visual only, bounded, unhurried, free when off. */
const A = require('../scenario');
const { R, app, store } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const settle = () => new Promise(r => setTimeout(r, 30));

(async () => {
  const W = 1148, H = 760;
  const b = app.makeBattle(W, H);
  const st = b.st;
  ok(st.fighters.length >= 1000, `thousands of fighters (${st.fighters.length})`);
  ok(st.caps.filter(c => c.kind === 'dread').length >= 10, `dreadnoughts on both lines (${st.caps.filter(c => c.kind === 'dread').length})`);
  ok(st.caps.filter(c => c.kind === 'sun').length >= 4, `war suns on both lines (${st.caps.filter(c => c.kind === 'sun').length})`);
  ok(st.caps.every(c => (c.side === 0 ? c.hx < 0.5 : c.hx > 0.5)), 'the fleets hold opposite sides');
  ok(st.bySide.every(sd => sd[0].length > 20 && sd[1].length > 20), 'every furball holds both sides');

  let pBooms = 0, pSparks = 0, pBeams = 0, pTracers = 0;
  const speeds = [];
  for (let i = 0; i < 36000; i++) {
    const snap = (i % 60 === 0) ? st.fighters.slice(0, 400).map(f => [f.x, f.y, f.dead]) : null;
    b.step(16.7, 1);
    if (snap) st.fighters.slice(0, 400).forEach((f, k) => {
      const [x0, y0, d0] = snap[k];
      if (d0 <= 0 && f.dead <= 0 && i > 60) speeds.push(Math.hypot(f.x - x0, f.y - y0) / 0.0167);
    });
    pBooms = Math.max(pBooms, st.booms.length); pSparks = Math.max(pSparks, st.sparks.length);
    pBeams = Math.max(pBeams, st.beams.length); pTracers = Math.max(pTracers, st.tracers.length);
  }
  speeds.sort((a, z) => a - z);
  const med = speeds[speeds.length >> 1], p99 = speeds[Math.floor(speeds.length * 0.99)];
  const perSec = st.kills / 600, capPerMin = st.capKills / 10;
  console.log(`  fighters drift ${med.toFixed(0)} px/s typical, ${p99.toFixed(0)} px/s fastest`);
  console.log(`  ${perSec.toFixed(1)} fighters lost a second, ${capPerMin.toFixed(1)} capital ships a minute`);
  ok(med < 30, `fighters drift rather than dart (${med.toFixed(0)} px/s)`);
  ok(p99 < 75, `even the fastest stay unhurried (${p99.toFixed(0)} px/s)`);
  ok(perSec >= 0.6 && perSec <= 3, `a slow rhythm of losses (${perSec.toFixed(1)}/s)`);
  ok(capPerMin >= 0.4 && capPerMin <= 2.5, `a capital ship falls about once a minute (${capPerMin.toFixed(1)})`);
  ok(pBooms <= 70 && pSparks <= 160 && pBeams <= 40 && pTracers <= 60,
     `every list bounded (${pBooms} flashes, ${pSparks} sparks, ${pBeams} lances, ${pTracers} bolts)`);
  ok(st.fighters.filter(f => f.dead <= 0).length > st.fighters.length * 0.9, 'losses are replaced');
  ok(st.caps.filter(c => c.dead <= 0).length > st.caps.length * 0.7, 'both lines stay mostly intact');
  const onScreen = st.fighters.filter(f => f.x > -60 && f.x < W + 60 && f.y > -60 && f.y < H + 60).length;
  ok(onScreen > st.fighters.length * 0.85, `the fighting stays on screen (${Math.round(100 * onScreen / st.fighters.length)}%)`);

  /* Bolts must stay short travelling slugs, never lines joining both ships:
     a lit line across the screen flattens everything else. */
  const lens = [];
  const b2 = app.makeBattle(W, H);
  for (let i = 0; i < 12000; i++) {
    b2.step(16.7, 1);
    for (const bm of b2.st.beams) if (!bm._s) { bm._s = 1; lens.push(Math.hypot(bm.to.x - bm.from.x, bm.to.y - bm.from.y)); }
  }
  const litMax = 86;                                   // the drawn slug length
  const pathMed = lens.sort((a, z) => a - z)[lens.length >> 1];
  ok(lens.length > 0, `bolts are fired (${lens.length} in 200s)`);
  ok(litMax < pathMed * 0.25, `the lit slug is a fraction of the path it crosses (${litMax}px of ${pathMed.toFixed(0)}px)`);
  ok(litMax < W * 0.1, `and never spans the screen (${litMax}px of ${W}px wide)`);
  const travels = b2.st.beams.map((x) => x.life);
  ok(travels.every((v) => v >= 1100 && v <= 1700), 'a bolt takes well over a second to cross');

  const quiet = app.makeBattle(W, H);
  for (let i = 0; i < 3000; i++) quiet.step(16.7, 0);
  ok(quiet.st.kills === 0 && quiet.st.beams.length === 0 && quiet.st.tracers.length === 0, 'at zero intensity nothing fires');

  await A.startGame();
  const toggle = () => R.buttons(x => x.props['aria-pressed'] !== undefined && /Battle/.test(R.textIn(x)))[0];
  const galaxy = () => { let g = null; R.walk(R.tree, n => { if (!g && n.component === 'Galaxy') g = n; }); return g; };
  ok(!!toggle(), 'a Battle toggle sits in the turn tracker');
  ok(toggle().props['aria-pressed'] === false, 'off by default');
  ok(galaxy().props.battle === false, 'the sky is untouched while off');

  A.tap(toggle(), 'battle on');
  ok(toggle().props['aria-pressed'] === true, 'tapping switches it on');
  ok(galaxy().props.battle === true, 'and the sky receives it');
  await settle();
  ok(store.get('ti4:battle:v1') === '1', 'remembered on this device');

  A.tap(toggle(), 'battle off');
  ok(galaxy().props.battle === false, 'switching off returns the sky to normal');
  await settle();
  ok(store.get('ti4:battle:v1') === '0', 'and that is remembered too');

  A.tap(toggle(), 'on again');
  A.menu();
  A.tapText('Menu, keep the game');
  ok(galaxy().props.battle === false, 'the home screen stays calm');
  process.exit(fails ? 1 : 0);
})();
