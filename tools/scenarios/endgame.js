/* Ending the game must be possible from every phase, especially at the cap. */
const A = require('../scenario');
const { R } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  await A.startGame();
  ok(A.playOutActionPhase(), 'the action phase plays out to completion');
  A.tapText('Go to status phase');
  ok(R.text().includes('Status phase, in order'), 'status phase reached');

  for (let i = 0; i < 10; i++) {
    const p = R.buttons(b => b.props['aria-label'] === 'increase');
    A.tap(p[0], 'vp+');
  }
  ok(/reached 10 points/.test(R.text()), 'the victory banner appears');
  const end = R.button('End game');
  ok(!!end, 'End game is reachable at the point cap');
  A.tap(end, 'end');
  ok(R.text().includes('Final standings'), 'the summary renders');
  ok(R.text().includes('Time at the table'), 'with time at the table');
  ok(/\d+\s*%\s*·/.test(R.text()), 'and each player a share of it');
  ok(R.text().includes('Saved to the archive'), 'and it reports being archived');
  process.exit(fails ? 1 : 0);
})();
