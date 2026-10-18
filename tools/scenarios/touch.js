/* This is a tablet passed around a table, often by someone holding dice.
   Anything tappable should meet the 44px touch guidance. Only elements with
   an explicit pixel size can be measured headlessly; padding-sized buttons
   are checked by their minHeight where they set one. */
const A = require('../scenario');
const { R } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const MIN = 44;
const found = new Map();

function scan(screen) {
  for (const b of R.buttons()) {
    const s = b.props.style || {};
    const w = typeof s.width === 'number' ? s.width : null;
    const h = typeof s.height === 'number' ? s.height : (typeof s.minHeight === 'number' ? s.minHeight : null);
    if (w === null && h === null) continue;          // padding-sized, cannot measure here
    const label = (b.props['aria-label'] || R.textIn(b) || '?').slice(0, 24);
    const key = `${screen}|${label}|${w}x${h}`;
    if (!found.has(key)) found.set(key, { screen, label, w, h });
  }
}

(async () => {
  scan('home');
  A.tapText('New game');
  await A.settle();
  scan('setup');
  A.tapText('Randomise');
  A.tapText('Begin round 1');
  scan('strategy');
  A.openScores();
  scan('scores');
  const close = R.button('Close');
  if (close) A.tap(close, 'close');

  const small = [...found.values()].filter((e) => {
    const w = e.w === null ? MIN : e.w;
    const h = e.h === null ? MIN : e.h;
    return w < MIN || h < MIN;
  });

  console.log(`  measured ${found.size} sized controls across 4 screens`);
  for (const e of small) console.log(`    ${e.w ?? 'auto'}x${e.h ?? 'auto'}  ${e.screen}: ${e.label}`);

  ok(small.length === 0, `every sized control meets the ${MIN}px touch standard (${small.length} under)`);

  /* the controls that matter most, by name */
  const undo = R.buttons((b) => b.props['aria-label'] === 'Undo')[0];
  ok(undo && undo.props.style.width >= MIN && undo.props.style.height >= MIN,
    `undo, the most-used control, is at least ${MIN}px (${undo && undo.props.style.width}x${undo && undo.props.style.height})`);

  process.exit(fails ? 1 : 0);
})();
