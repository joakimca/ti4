# Extracomputer — working notes

A Twilight Imperium IV table console. Runs as a standalone web app on an iPad
in the middle of the table: faction draft, game tracker, archive.

Live at https://joakimca.github.io/ti4/ via GitHub Pages from `main`.

## Shape of the repo

```
src/app.jsx       the only source file. Edit this.
index.html        BUILD OUTPUT — never hand-edit, it is regenerated
icon.png          app icon (Mecatol Rex and its first ring of tiles)
vendor/           React 18 UMD, inlined into index.html at build time
tools/build.js    src/app.jsx -> index.html
tools/test.js     runs every scenario
tools/scenarios/  the test suite
```

## Build and test

```
node tools/build.js           # regenerate index.html
node tools/build.js --check   # fail if index.html is stale, write nothing
node tools/test.js            # all scenarios (~101 assertions)
node tools/test.js ring dial  # just those
```

`index.html` is committed because GitHub Pages serves it directly. **Always
rebuild and commit it alongside any `src/app.jsx` change**, or the deployed
site silently keeps the old code. `--check` catches that.

## Why the toolchain is unusual

The sandbox has no npm access, so there is no `node_modules` and never will be:

- **tsc, not Babel** for JSX. TypeScript transpiles it fine. Type errors are
  expected in a plain-JS codebase and do not block emit; only a missing output
  matters.
- **`tools/minireact.js`, not jsdom.** A small synchronous React substitute,
  enough to mount the real app, click real buttons and assert on real rendered
  output. Hook state is keyed by tree position; setState re-renders from the
  root. It handles refs, imperative handles and a controllable frame clock, so
  the dial can actually spin in tests.
- **React is vendored**, not fetched. The published page has no third-party
  runtime dependency and works offline once loaded.

## Things that were hard-won

Don't undo these without reading the reasoning.

- **Undo is the whole point.** Every mutation goes through one reducer and the
  history stack. Anything that mutates game state outside it breaks undo.
- **Naalu holds initiative 0** automatically each strategy phase, regardless of
  which cards they took. Argent Flight's Zeal puts them first in vote order;
  the Speaker votes last.
- **Pass is locked** until a player has played every strategy card they hold.
  Enforced in the reducer, not just the UI, so it cannot be routed around.
- **Seats sit on the top arc in turn order**, spaced evenly *horizontally*.
  Equal angles bunch the ends together and destroy the left-to-right reading.
  `tools/scenarios/geometry.js` checks nothing escapes the ring, collides with
  the centre card, or reaches the iPad status bar, across 7 viewports x 3-8
  players. Below `SEAT_MIN_SCALE` the ring is dropped entirely and the
  turn-order strip takes over — squashing it would be illegible.
- **The dial commits on Continue, not on landing.** Removing the faction when
  it lands redraws the dial one slice short under a stationary needle, so it
  appears to point at a different faction than the one drafted.
- **Dial labels are measured and fitted** to the space that exists. Fixed sizes
  overflowed in 84 of 720 size/count combinations.
- **Safe-area insets** keep the UI clear of the iPad status bar and home
  indicator in standalone mode. They are zero in a browser tab.
- **Battle mode is visual only.** Kept outside game state: not in undo, the
  save, or the archive. Paced deliberately slowly — fighters drift at about
  8 px/s and a capital ship falls roughly once a minute. It reads as epic
  rather than stressful, which took a rewrite to get right.
- **Starting a new game archives whatever it replaces**, marked unfinished so
  it counts toward time at the table but credits nobody with a win.

## Deploying

Commit and push to `main`; Pages redeploys itself in about a minute. On the
iPad, delete the home-screen tile and re-add it after a deploy — iOS caches
standalone web apps hard and will not refetch on its own.

## Unverified

Nothing here has been tested on a real iOS device from this sandbox. Layout,
geometry and logic are verified headlessly; frame rate, the Add to Home Screen
flow, and the wake lock inside the standalone shell are not.
