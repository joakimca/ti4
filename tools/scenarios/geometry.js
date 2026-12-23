/* Seats sit on the top arc in turn order. Nothing may escape the ring,
   collide with the centre card, or reach the iPad status bar. */
const { makeHost } = require('../harness');
const { app } = makeHost();
const { SEAT_PAD_X: PX, SEAT_PAD_TOP: PT, SEAT_PAD_BOTTOM: PB,
        CHIP_W, CHIP_H, SPEAKER_OVERHANG: OVER, centreCardLayout,
        seatSlots, seatScale, CARD_ART } = app;

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const screens = [
  ['iPad Pro 12.9 landscape', 1366, 640],
  ['iPad Pro 11 landscape',   1194, 560],
  ['iPad 10.9 landscape',     1148, 548],
  ['iPad mini landscape',     1024, 480],
  ['iPad portrait',            820, 900],
  ['split view',               600, 520],
  ['narrow split',             480, 640],
];

let worstTop = Infinity, worstEdge = Infinity, worstCard = Infinity, worstGap = Infinity, banners = 0;

for (const [name, W, H] of screens) {
  for (let n = 3; n <= 8; n++) {
    const L = centreCardLayout(W, H, n);
    if (L.mode === 'banner') banners++;
    const iw = W - 2 * PX, ih = H - PT - PB;
    const cw = L.w;
    const sc = seatScale(W, n);
    const cwChip = CHIP_W * sc, chChip = CHIP_H * sc;
    const xs = [];
    for (const slot of seatSlots(n)) {
      const cx = PX + (slot.x / 100) * iw;
      const cy = PT + (slot.y / 100) * ih;
      xs.push(cx);
      if (L.mode === 'banner') continue;

      const top = cy - chChip / 2 - OVER * sc;
      worstTop = Math.min(worstTop, top);
      if (top < 0) console.log(`   TOP BAR HIT: ${name} n=${n} by ${(-top).toFixed(1)}px`);

      const edge = Math.min(cx - cwChip / 2, W - (cx + cwChip / 2), H - (cy + chChip / 2));
      worstEdge = Math.min(worstEdge, edge);
      if (edge < 0) console.log(`   escape: ${name} n=${n} by ${(-edge).toFixed(1)}px`);

      const dx = Math.abs(cx - (PX + iw / 2)) - (cwChip / 2 + cw / 2);
      const dy = Math.abs(cy - (PT + L.y)) - (chChip / 2 + L.h / 2);
      const clear = Math.max(dx, dy);
      worstCard = Math.min(worstCard, clear);
      if (clear < 0) console.log(`   card overlap: ${name} n=${n} by ${(-clear).toFixed(1)}px`);
    }
    if (L.mode !== 'banner') {
      for (let i = 1; i < xs.length; i++) worstGap = Math.min(worstGap, (xs[i] - xs[i - 1]) / cwChip);
      if (!xs.every((v, i) => i === 0 || v > xs[i - 1])) ok(false, `${name} n=${n} seats not left to right`);
    }
  }
}

ok(worstTop >= 0, `no seat, SPEAKER pill included, reaches the top bar (tightest ${worstTop.toFixed(1)}px)`);
ok(worstEdge >= 0, `no seat escapes the ring (tightest ${worstEdge.toFixed(1)}px)`);
ok(worstCard >= 0, `no seat overlaps the centre card (tightest ${worstCard.toFixed(1)}px)`);
ok(worstGap >= 1, `neighbouring seats never overlap (tightest gap ${worstGap.toFixed(2)}x the chip)`);
ok(banners <= 8, `the ring is dropped only where it cannot fit (${banners} of ${screens.length * 6})`);
ok(app.ringFits(1148, 8), 'a full iPad landscape fits eight players');
ok(!app.ringFits(480, 8), 'a narrow split view falls back to the strip');

const ys = seatSlots(5).map(s => s.y);
ok(Math.max(...ys) <= 50.01, `every seat sits in the top half (lowest ${Math.max(...ys).toFixed(0)}%)`);
ok(Math.min(...ys) <= 0.01, 'the middle seat reaches the top of the ring');
const xo = seatSlots(5).map(s => s.x);
ok(xo[0] < 1 && xo[4] > 99, `the run spans the full width (${xo[0].toFixed(0)}% to ${xo[4].toFixed(0)}%)`);

let worstBottom = Infinity;
for (const [, W, H] of screens) for (let n = 3; n <= 8; n++) {
  const L = centreCardLayout(W, H, n);
  if (L.mode === 'banner') continue;
  const ih = H - PT - PB;
  worstBottom = Math.min(worstBottom, ih - (L.y + L.h / 2));
}
ok(worstBottom >= 0, `the card stays inside the ring (tightest ${worstBottom.toFixed(1)}px)`);

/* it is read from the far side of the table */
for (const [name, W, H] of screens.slice(0, 5)) for (const n of [4, 6, 8]) {
  const L = centreCardLayout(W, H, n);
  ok(L.mode === 'centre' && L.w >= W * 0.45 && L.h >= 240, `${name} n=${n}: the turn card is big (${L.w}x${L.h})`);
  ok(L.w - L.h * CARD_ART > L.w * 0.5, `${name} n=${n}: the whole portrait leaves half the card for the name`);
}

console.log(`  heat by round: ${[1,2,3,4,5,6,8].map(r => `R${r} ${app.roundHeat(r).toFixed(2)}`).join('  ')}`);
ok(app.roundHeat(1) === 0, 'round 1 is a cold sky');
ok(app.roundHeat(5) >= 0.999, 'round 5 reaches full intensity');
ok(app.roundHeat(9) <= 1, 'a long game holds at the ceiling');

process.exit(fails ? 1 : 0);
