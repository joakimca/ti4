/* Dial labels must fit the space that actually exists. Canvas has no real
   text metrics here, so a conservative width model stands in. */
const A = require('../scenario');
const { app } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const WIDE = 0.68, NARROW = 0.30;
const narrowChars = new Set("iljtfr'.-I ".split(''));
const widthOf = (text, px) => text.split('').reduce((w, ch) => w + px * (narrowChars.has(ch) ? NARROW : WIDE), 0);

function fit(text, maxW, maxH) {
  let size = Math.round(Math.min(16, Math.max(7, maxH)) * 2) / 2;
  while (size > 7 && widthOf(text, size) > maxW) size -= 0.5;
  let label = text, truncated = false;
  if (widthOf(label, size) > maxW) {
    while (label.length > 2 && widthOf(label + '…', size) > maxW) label = label.slice(0, -1);
    label += '…'; truncated = true;
  }
  return { label, size, truncated };
}
function geometry(CS, n) {
  const rOuter = CS / 2 - 2, rBezel = rOuter * 0.885, rHub = rOuter * 0.235;
  const span = (Math.PI * 2) / n, rIn = rHub + 7, rOut = rBezel - 5, rTextOuter = rOut - 12;
  const rMid = (rIn + rTextOuter) / 2;
  return { maxW: rTextOuter - rIn - 4, maxH: 2 * rMid * Math.sin(span / 2) * 0.62, rTextOuter, rHub };
}

const names = app.FACTIONS.map(f => f.short);
const longest = names.reduce((a, b) => (b.length > a.length ? b : a));
ok(names.length === 30, `30 faction labels (longest "${longest}")`);

const sizes = [['landscape', 440], ['portrait', 380], ['split view', 300], ['smallest', 260]];
let worst = 99, overflow = 0, intoHub = 0, truncations = 0;
for (const [, CS] of sizes) {
  for (const n of [2, 5, 12, 20, 25, 30]) {
    const g = geometry(CS, n);
    for (const nm of names) {
      const f = fit(nm, g.maxW, g.maxH);
      const w = widthOf(f.label, f.size);
      if (w > g.maxW + 0.01) overflow++;
      if (g.rTextOuter - w < g.rHub) intoHub++;
      if (f.truncated) truncations++;
      worst = Math.min(worst, f.size);
    }
  }
}
ok(overflow === 0, `no label exceeds its slice (${overflow} overflows across 720 combinations)`);
ok(intoHub === 0, `no label runs into the hub (${intoHub})`);
ok(worst >= 7, `labels never shrink below 7px (smallest ${worst}px)`);
ok(truncations === 0, `no label needs truncating (${truncations})`);

const OLD = (n) => (n <= 12 ? 15 : n <= 18 ? 12.5 : n <= 24 ? 10.5 : 9.2);
let oldOverflow = 0;
for (const [, CS] of sizes) for (const n of [2, 5, 12, 20, 25, 30]) {
  const g = geometry(CS, n);
  for (const nm of names) if (widthOf(nm, OLD(n)) > g.maxW) oldOverflow++;
}
ok(oldOverflow > 0, `the fitting fixes a real overflow (${oldOverflow} fixed-size labels would have spilled)`);
process.exit(fails ? 1 : 0);
