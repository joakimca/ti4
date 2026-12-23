/* Loads the compiled app against the mini renderer, with a headless canvas,
   an in-memory storage shim, and clocks the tests can drive. */
const fs = require("fs");
const path = require("path");
const { createRenderer } = require("./minireact");

/* Internals the scenarios assert against. */
const EXPORTS = [
  "reducer", "initialState", "initiativeOrder", "initiativeOf", "speakerOrder", "voteOrder",
  "currentPicker", "picksPerPlayer", "STRATEGIES", "FACTIONS", "COLORS", "EXPANSIONS",
  "fmtClock", "fmtLong", "STATUS_STEPS", "AGENDA_SECTIONS", "AGENDA_STEP_COUNT",
  "toArchiveRecord", "factionTotals", "commanderTotals", "roundHeat", "centreCardLayout",
  "cardWidthFor", "seatSlots", "seatScale", "ringFits", "CARD_CY", "makeBattle",
  "SEAT_PAD_X", "SEAT_PAD_TOP", "SEAT_PAD_BOTTOM", "CHIP_W", "CHIP_H", "SPEAKER_OVERHANG",
  "Extracomputer", "T", "hexToRgb", "standings", "factionLine", "STRATEGY_MARK",
];

function makeHost() {
  const R = createRenderer();
  const store = new Map();

  /* The action bar ignores a second press inside 450ms, which real fingers
     need and synthetic clicks trip over. Give tests a clock they can advance. */
  const realNow = Date.now;
  let offset = 0;
  Date.now = () => realNow.call(Date) + offset;
  const advance = (ms) => { offset += ms; };

  /* Frames are queued and flushed by the test, with a clock it controls, so a
     4.2 second dial spin can be completed in one step. */
  let perfNow = 1000;
  let rafQueue = [];
  let rafId = 0;
  const raf = (cb) => { rafQueue.push(cb); return ++rafId; };
  const flushFrames = (count = 1, stepMs = 16) => {
    for (let i = 0; i < count; i++) {
      const q = rafQueue; rafQueue = [];
      perfNow += stepMs;
      for (const cb of q) cb(perfNow);
    }
  };

  const ctx2d = new Proxy({}, {
    get: (t, k) => {
      if (k === "canvas") return { width: 1180, height: 700 };
      if (k === "createRadialGradient" || k === "createLinearGradient") return () => ({ addColorStop() {} });
      if (k === "measureText") return () => ({ width: 40 });
      if (k in t) return t[k];
      return () => {};
    },
    set: () => true,
  });
  const mkCanvas = () => ({
    width: 0, height: 0, style: {},
    getContext: () => ctx2d,
    getBoundingClientRect: () => ({ width: 1180, height: 700, top: 0, left: 0 }),
  });

  const win = {
    React: R.React,
    devicePixelRatio: 2,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: raf,
    cancelAnimationFrame() {},
    setTimeout: (f, ms) => setTimeout(f, ms),
    clearTimeout: (h) => clearTimeout(h),
    setInterval: () => 0,
    clearInterval() {},
    performance: { now: () => perfNow },
    URL: { createObjectURL: () => "blob:x" },
    storage: {
      get: (k) => Promise.resolve(store.has(k) ? { key: k, value: store.get(k), shared: false } : null),
      set: (k, v) => { store.set(k, v); return Promise.resolve({ key: k, value: v, shared: false }); },
      delete: (k) => { store.delete(k); return Promise.resolve({ key: k, deleted: true }); },
      list: () => Promise.resolve({ keys: [...store.keys()] }),
    },
  };
  const doc = {
    createElement: (t) => (t === "canvas" ? mkCanvas() : { style: {}, appendChild() {}, setAttribute() {} }),
    addEventListener() {}, removeEventListener() {},
    head: { appendChild() {} },
    visibilityState: "visible",
  };

  global.window = win;
  global.document = doc;
  global.navigator = { wakeLock: null };
  global.ResizeObserver = undefined;
  global.requestAnimationFrame = win.requestAnimationFrame;
  global.cancelAnimationFrame = win.cancelAnimationFrame;
  global.performance = win.performance;
  global.React = R.React;

  const compiled = path.join(__dirname, "app.compiled.js");
  if (!fs.existsSync(compiled)) {
    throw new Error("tools/app.compiled.js missing — run `node tools/build.js` first");
  }
  const code = fs.readFileSync(compiled, "utf8");
  const exported = {};
  const fn = new Function(
    "exports",
    code + "\n;" + EXPORTS.map((n) => `try{exports.${n}=${n}}catch(e){}`).join(";")
  );
  fn(exported);

  return { R, app: exported, store, advance, flushFrames };
}

module.exports = { makeHost };
