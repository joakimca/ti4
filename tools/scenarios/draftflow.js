/* A whole draft, start to finish: every spin lands on the reveal card,
   every hand fills, a lock-in per player, and the picks carry into the
   seating screen. Then the phase curtain, and its silence on undo. */
const A = require('../scenario');
const { R, app } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const comp = (name) => { let f = null; R.walk(R.tree, (n) => { if (!f && n.component === name) f = n; }); return f; };
const comps = (name) => { const out = []; R.walk(R.tree, (n) => { if (n.component === name) out.push(n); }); return out; };

(async () => {
  A.tapText('Faction draft');
  A.tapText('Begin draft');

  let reveals = 0, cardsShown = 0, spins = 0;
  for (let i = 0; i < 40; i++) {
    const spin = R.button('Spin for');
    if (!spin) break;
    A.tap(spin, 'spin');
    A.flushFrames(1, 16);
    A.flushFrames(1, 6000);
    R.rerender();
    spins++;
    const rev = comp('DraftReveal');
    if (rev) {
      reveals++;
      const card = comp('HoloCard');
      if (card && card.props.id === rev.props.faction.id) cardsShown++;
    }
    const next = R.button('Reveal results') || R.button('Continue');
    A.tap(next, 'continue');
  }
  ok(spins === 12, `four players, three drafts each: ${spins} spins`);
  ok(reveals === spins, `every landing raises the reveal (${reveals}/${spins})`);
  ok(cardsShown === spins, `and holds up that faction's card (${cardsShown}/${spins})`);
  ok(R.text().includes('YOUR HANDS'), 'the draft ends on the hands');

  const picks = R.buttons((b) => b.props['data-pick']);
  ok(picks.length === 12, `twelve dealt cards to choose from (${picks.length})`);
  const ids = picks.map((b) => b.props['data-pick']);
  ok(new Set(ids).size === ids.length, 'no faction was dealt twice');
  ok(comps('FactionTile').length >= 12, 'each one shown with its art');

  const start = () => R.buttons((b) => R.textIn(b) === 'Start game with these')[0];
  ok(start() && start().props.disabled, 'starting waits until every hand has a lock-in');

  const chosen = [];
  for (let p = 0; p < 4; p++) {
    const mine = R.buttons((b) => b.props['data-pick'] && / for Player \d$/.test(b.props['aria-label'])
      && b.props['aria-label'].endsWith(`Player ${p + 1}`));
    A.tap(mine[p % mine.length], 'lock');
    chosen.push(mine[p % mine.length].props['data-pick']);
  }
  ok(R.text().split('LOCKED').length - 1 === 4, 'each lock-in is stamped');
  const again = R.buttons((b) => b.props['data-pick'] === chosen[0])[0];
  A.tap(again, 'unlock');
  ok(R.text().split('LOCKED').length - 1 === 3, 'tapping a locked card releases it');
  A.tap(R.buttons((b) => b.props['data-pick'] === chosen[0])[0], 'relock');
  ok(start() && !start().props.disabled, 'with four locked in, the game can start');

  A.tap(start(), 'start');
  await A.settle();
  ok(R.text().includes('Carried over from the draft'), 'the seating screen opens prefilled');
  const seated = comps('Crest').map((c) => c.props.factionId).filter(Boolean);
  ok(chosen.every((id) => seated.includes(id)), `with the four locked-in factions seated (${chosen.join(', ')})`);

  /* the curtain */
  A.tapText('Begin round 1');
  ok(R.text().includes('STRATEGY PHASE'), 'round one opens with the strategy phase curtain');
  for (let i = 0; i < 12; i++) { const f = R.button('Available'); if (!f) break; A.tap(f, 'card'); }
  A.tapText('Start action phase');
  ok(R.text().includes('ACTION PHASE'), 'the action phase gets its own');
  A.tap(R.buttons((b) => b.props['aria-label'] === 'Undo')[0], 'undo');
  ok(R.text().includes('Choosing now') || R.text().includes('All cards taken'), 'undo returns to the strategy phase');
  ok(!R.text().includes('ACTION PHASE') && !R.text().includes('STRATEGY PHASE'), 'and takes the announcement down instead of making a new one');
  process.exit(fails ? 1 : 0);
})();
