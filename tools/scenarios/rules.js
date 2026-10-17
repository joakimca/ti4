/* The game rules that must never regress. */
const A = require('../scenario');
const { R, app } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  ok(app.FACTIONS.length === 30, `all 30 factions present (${app.FACTIONS.length})`);
  ok(app.AGENDA_STEP_COUNT === 9, 'agenda checklist has 9 steps');
  ok(app.STATUS_STEPS.length === 8, 'status checklist has 8 steps');
  ok(app.picksPerPlayer(4) === 2 && app.picksPerPlayer(6) === 1, 'four players take two strategy cards each');

  // Naalu holds initiative 0 whatever cards it has
  const st = { players: [{ id: 'a', factionId: 'naalu', seat: 0 }, { id: 'b', factionId: 'sol', seat: 1 }],
               zeroTokenId: 'a', cards: { 1: { ownerId: 'b' }, 8: { ownerId: 'a' } } };
  ok(app.initiativeOf(st, 'a') === 0, 'Naalu has initiative 0 while holding card 8');
  ok(app.initiativeOrder(st)[0].id === 'a', 'and acts first');

  // Argent Zeal, Speaker last
  const st2 = { players: [{ id: 'x', factionId: 'sol', seat: 0 }, { id: 'y', factionId: 'argent', seat: 1 }, { id: 'z', factionId: 'winnu', seat: 2 }], speakerId: 'x' };
  ok(app.voteOrder(st2)[0].id === 'y', 'Argent Flight votes first (Zeal)');
  ok(app.voteOrder(st2)[2].id === 'x', 'the Speaker votes last');

  await A.startGame();
  const pass = R.buttons(b => R.textIn(b).trim() === 'Pass')[0];
  ok(pass && pass.props.disabled, 'pass is locked while a strategy card is unplayed');
  ok(R.text().includes('Cannot pass yet'), 'and says why');

  const undo = R.buttons(b => b.props['aria-label'] === 'Undo')[0];
  ok(undo && !undo.props.disabled, 'undo is available after moves');
  A.tap(undo, 'undo');
  ok(R.text().includes('Undone'), 'undo reports what it reversed');

  ok(!/Turn order/.test(R.text()), 'the duplicate turn-order strip is gone');
  process.exit(fails ? 1 : 0);
})();
