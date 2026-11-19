/* The dial must keep pointing at what it landed on until Continue, and only
   then drop that faction from the pool. */
const A = require('../scenario');
const { R } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const wheelNode = () => { let f = null; R.walk(R.tree, n => { if (!f && n.component === 'Wheel') f = n; }); return f; };
const poolLeft = () => { const m = R.text().match(/Pool left (\d+)/); return m ? Number(m[1]) : null; };
const spinning = () => { const m = R.text().match(/Spinning for ([A-Za-z0-9 ]+?) Pool/); return m ? m[1].trim() : null; };

(async () => {
  A.tapText('Faction draft');
  A.tapText('Begin draft');
  const before = poolLeft();
  const listBefore = wheelNode().props.list.map(f => f.id);
  const who = spinning();
  ok(before > 0 && listBefore.length === before, `dial opens with ${before} factions on it`);

  A.tapText('Spin for');
  A.flushFrames(1, 16);
  A.flushFrames(1, 6000);
  R.rerender();

  const t = R.text();
  ok(/Drafted/.test(t), 'the result is revealed above the dial');
  const listAfter = wheelNode().props.list.map(f => f.id);
  ok(listAfter.length === listBefore.length, `the dial keeps all ${listBefore.length} slices after landing`);
  ok(listAfter.join() === listBefore.join(), 'in the same order, so the needle still points at the winner');
  ok(poolLeft() === before, `the pool is untouched until Continue (${poolLeft()} of ${before})`);
  ok(!!R.button('Continue'), 'Continue is offered');
  ok(!R.button('Spin for'), 'no second spin while a result waits');

  const landed = listBefore.map(id => wheelNode().props.list.find(f => f.id === id))
    .map(f => ({ id: f.id, name: f.name, short: f.short }))
    .find(f => t.includes(f.name));
  ok(!!landed, `the revealed faction is on the dial (${landed && landed.name})`);

  A.tapText('Continue');
  R.rerender();
  const after = wheelNode().props.list.map(f => f.id);
  ok(poolLeft() === before - 1, `Continue removes exactly one faction (${poolLeft()} left)`);
  ok(landed && !after.includes(landed.id), 'and it is the one that was drafted');
  ok(spinning() !== who || R.text().includes('Round 1'), `play moves on (${spinning()})`);
  const ledger = (R.text().split('Ledger')[1] || '');
  ok(!!landed && ledger.includes(landed.short), `the pick shows in the ledger (${landed && landed.short})`);

  /* the draft has no undo, so walking out of it with picks made asks first */
  A.tapText('Restart draft');
  ok(!!R.button('Keep drafting'), 'restarting with a pick made asks first');
  A.tapText('Keep drafting');
  ok(poolLeft() === before - 1 && !R.button('Keep drafting'), 'and backing out keeps the draft as it was');
  process.exit(fails ? 1 : 0);
})();
