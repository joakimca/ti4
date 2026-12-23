/* Who won, what a line under a name says, and the card called out to the table. */
const A = require('../scenario');
const { R, app } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  /* a tie goes to initiative order, never to whoever thought the fastest */
  const cards = { 1: { ownerId: 'c' }, 2: { ownerId: 'b' }, 5: { ownerId: 'a' } };
  const p = (id, seat, vp, totalMs, factionId) => ({ id, seat, vp, totalMs, factionId, name: id, turns: 1, acts: {} });
  const st = {
    ...app.initialState(), cards, gameId: 'g', endedAt: 1,
    players: [p('a', 0, 10, 100, 'sol'), p('b', 1, 10, 9000, 'hacan'), p('c', 2, 8, 50, 'jolnar')],
  };
  ok(app.standings(st).map((x) => x.id).join('') === 'bac', 'a tie on points goes to the lower initiative');
  ok(app.toArchiveRecord(st, 1000).winnerFactionId === 'hacan', 'and the archive credits the same winner');
  ok(app.standings({ ...st, zeroTokenId: 'a' })[0].id === 'a', 'initiative 0 beats card 2');

  /* an unnamed player is not called the same thing twice */
  const sol = app.FACTIONS.find((f) => f.id === 'sol');
  ok(app.factionLine({ name: sol.short, factionId: 'sol' }) === sol.name, 'an unnamed player gets the full faction name beneath');
  ok(app.factionLine({ name: 'Joakim', factionId: 'sol' }) === sol.short, 'a named one gets the short');

  ok(app.STRATEGIES.every((s) => app.STRATEGY_MARK[s.n]), 'every strategy card has its mark');

  await A.startGame();
  const card = R.buttons((b) => b.props['data-play'] && b.props['data-play'] !== 3 && !b.props.disabled)[0];
  A.tap(card, 'play a card');
  ok(/Everyone else: use the secondary/.test(R.text()), 'a played strategy card is called out to the table');
  A.tap(R.buttons((b) => b.props['aria-label'] === 'Undo')[0], 'undo');
  ok(!/Everyone else: use the secondary/.test(R.text()), 'undo takes the call back with it');
  process.exit(fails ? 1 : 0);
})();
