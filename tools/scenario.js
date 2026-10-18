/* One scenario per process, so instances never cross-contaminate. */
const { makeHost } = require('./harness');
const h = makeHost();
const { R, app, advance, store, flushFrames } = h;
R.mount(R.React.createElement(app.Extracomputer));

const api = {
  R, app, store, advance, flushFrames,
  tap(node, what) { advance(500); R.click(node, what); },
  tapText(label) { advance(500); R.clickText(label); },
  /* starting or abandoning a game files the previous one first, which is
     async, so tests wait a macrotask for the screen to settle */
  settle() { return new Promise((r) => setTimeout(r, 30)); },
  async startGame() {
    this.tapText('New game');
    await this.settle();
    this.tapText('Randomise');
    this.tapText('Begin round 1');
    for (let i = 0; i < 12; i++) { const f = R.button('Available'); if (!f) break; this.tap(f, 'card'); }
    this.tapText('Start action phase');
  },
  openScores() {
    const top = R.buttons(b => /^[0-9 ]+$/.test(R.textIn(b)))[0];
    this.tap(top, 'top bar scores');
  },
  scoreTo(n, which = 1) {
    this.openScores();
    for (let i = 0; i < n; i++) {
      const p = R.buttons(b => b.props['aria-label'] === 'increase');
      this.tap(p[which], 'vp+');
    }
    const c = R.button('Close'); if (c) this.tap(c, 'close');
  },
  playOutActionPhase() {
    for (let g = 0; g < 80; g++) {
      if (R.text().includes('Go to status phase')) return true;
      const card = R.buttons(b => /Leadership|Diplomacy|Politics|Construction|Trade|Warfare|Technology|Imperial/.test(R.textIn(b))
        && !/played/i.test(R.textIn(b)) && !b.props.disabled)[0];
      const pass = R.buttons(b => R.textIn(b).trim() === 'Pass' && !b.props.disabled)[0];
      if (card) this.tap(card, 'card');
      else if (pass) this.tap(pass, 'pass');
      else return false;
    }
    return false;
  },
  menu() {
    const m = R.buttons(b => b.props['aria-label'] === 'Menu')[0];
    this.tap(m, 'menu');
  },
  /* abandoning asks once before it acts */
  abandon() {
    this.tapText('Abandon and start over');
    this.tapText('Yes, abandon');
  },
};
module.exports = api;
