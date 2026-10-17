/* The ring says who is playing and who is next, left to right. */
const A = require('../scenario');
const { R } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const labels = () => R.all('div', n => n.props['data-seat-status']).map(n => R.textIn(n));

(async () => {
  await A.startGame();
  let L = labels();
  ok(L.filter(x => x === 'Playing').length === 1, 'exactly one seat marked Playing');
  ok(L.filter(x => x === 'Up next').length === 1, 'exactly one seat marked Up next');
  console.log('  ring reads:', L.join(' / '));

  const dashed = R.all('path', n => n.props.strokeDasharray);
  const stretched = R.all('svg', n => n.props.preserveAspectRatio === 'none');
  ok(dashed.length === 0 && stretched.length === 0, 'the dashed direction arc is gone');

  const seats = R.all('div', n => n.props.style && String(n.props.style.top || '').endsWith('%')
    && n.props.style.transform && String(n.props.style.transform).includes('scale'));
  const lefts = seats.map(n => parseFloat(n.props.style.left));
  const tops = seats.map(n => parseFloat(n.props.style.top));
  ok(lefts.length === 4, `four seats on the arc (${lefts.length})`);
  ok(lefts.every((v, i) => i === 0 || v > lefts[i - 1]), `seats run left to right (${lefts.map(v => v.toFixed(0) + '%').join(' ')})`);
  ok(tops.every(v => v <= 50.01), `every seat in the top half (lowest ${Math.max(...tops).toFixed(0)}%)`);

  ok(R.text().includes('SPEAKER'), 'the Speaker is labelled SPEAKER, not S');

  const cubes = R.all('span', n => /^\d$/.test(R.textIn(n)) && n.props.title
    && /Leadership|Diplomacy|Politics|Construction|Trade|Warfare|Technology|Imperial/.test(n.props.title));
  ok(cubes.length === 8, `one strategy cube per card held, shown once (${cubes.length})`);
  ok(cubes.every(n => n.props.style.opacity === 1), 'unplayed cubes are at full strength');

  const before = L.join('|');
  const card = R.buttons(b => /Leadership|Diplomacy|Politics|Construction|Trade|Warfare|Technology|Imperial/.test(R.textIn(b)) && !b.props.disabled)[0];
  A.tap(card, 'play a card');
  const played = R.all('span', n => n.props.title && /\(played\)/.test(n.props.title));
  ok(played.length >= 1, `a played card is marked as such (${played.length})`);
  ok(played.every(n => n.props.style.opacity < 1), 'and faded out');

  L = labels();
  ok(L.join('|') !== before, 'the markers follow the turn');
  ok(L.filter(x => x === 'Playing').length === 1, 'still exactly one Playing');

  let guard = 0;
  while (!R.text().includes('Passed') && guard++ < 40) {
    const c2 = R.buttons(b => /Leadership|Diplomacy|Politics|Construction|Trade|Warfare|Technology|Imperial/.test(R.textIn(b))
      && !/played/i.test(R.textIn(b)) && !b.props.disabled)[0];
    const p2 = R.buttons(b => R.textIn(b).trim() === 'Pass' && !b.props.disabled)[0];
    if (c2) A.tap(c2, 'card'); else if (p2) A.tap(p2, 'pass'); else break;
  }
  L = labels();
  ok(L.includes('Passed'), 'a player who passes is marked Passed');
  ok(L.filter(x => x === 'Up next').length <= 1, 'never more than one Up next');
  process.exit(fails ? 1 : 0);
})();
