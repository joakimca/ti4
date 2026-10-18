/* Starting a new game must file the one it replaces. */
const A = require('../scenario');
const { R, app, store } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const readArchive = () => { const raw = store.get('ti4:archive:v2'); return raw ? JSON.parse(raw) : []; };
const settle = () => new Promise(r => setTimeout(r, 60));

(async () => {
  await A.startGame();
  A.scoreTo(4);
  await settle();
  ok(readArchive().length === 0, 'nothing archived while the game is running');

  A.menu();
  A.tapText('Abandon and start over');
  ok(!!R.button('Yes, abandon'), 'abandoning asks before it acts, since it cannot be undone');
  ok(!!R.button('Keep playing'), 'and offers a way out');
  A.tapText('Keep playing');
  ok(!R.button('Yes, abandon'), 'backing out leaves the game alone');
  await settle();
  ok(readArchive().length === 0, 'and nothing was filed');

  A.abandon();
  await settle();
  let arch = readArchive();
  ok(arch.length === 1, `the abandoned game was archived (${arch.length})`);
  ok(arch[0].completed === false, 'marked unfinished');
  ok(arch[0].winnerFactionId === null, 'no winner credited');
  ok(arch[0].players.some(p => p.vp === 4), 'points at the moment of abandonment kept');

  A.tapText('New game');
  await settle();
  A.tapText('Randomise');
  A.tapText('Begin round 1');
  for (let i = 0; i < 12; i++) { const f = R.button('Available'); if (!f) break; A.tap(f, 'card'); }
  A.tapText('Start action phase');
  A.scoreTo(10);
  A.tap(R.button('End game'), 'end');
  await settle();
  arch = readArchive();
  ok(arch.length === 2, `both games on file (${arch.length})`);
  ok(arch.some(g => g.completed !== false && g.winnerFactionId), 'the finished game credits a winner');

  const totals = app.factionTotals(arch);
  ok(totals.reduce((n, t) => n + t.games, 0) === 8, 'every seat counts toward time played');
  ok(totals.reduce((n, t) => n + t.wins, 0) === 1, 'only the finished game awards a win');

  const before = readArchive().length;
  A.tapText('New game');
  await settle();
  A.tapText('Randomise');
  A.tapText('Begin round 1');
  A.menu();
  A.abandon();
  await settle();
  ok(readArchive().length === before, 'an untouched game is not archived');
  process.exit(fails ? 1 : 0);
})();
