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
tools/sigilfit.py proves every sigil fits inside its crest plate
tools/snapshot.js dumps a battle frame as JSON
tools/preview.py  draws that frame, to judge battle mode without a browser
tools/preview_crest.py  draws all 30 crests as a contact sheet
```

## Build and test

```
node tools/build.js           # regenerate index.html
node tools/build.js --check   # fail if index.html is stale, write nothing
node tools/test.js            # all scenarios (~112 assertions)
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
- **Capital fire is a travelling bolt, never a line joining both ships.** The
  fleets sit on opposite sides, so a lit line between them spanned 70% of the
  screen and carried ~360 fighters' worth of ink in one hard stroke, which
  flattened everything else. It is now a short slug with a fading tail that
  crosses the gap over about 1.4s and arrives as the hit lands: 13x less ink.
- **Factions wear crests, not bare line art.** `Crest` sets the sigil in a hex
  plate — the board's own tile shape, matching the app icon and the dial hub —
  filled in the faction's house colour with a rim in the player's plastic, so
  one badge says who and what. The turn state is a gold hex ring around it.
  A glyph poking through the plate edge is invisible to a headless test, so
  `tools/sigilfit.py` checks the fit geometrically and runs in the suite.
  Plain `Sigil` is still right anywhere small or dense.
- **Sigils are filled silhouettes, not outlines.** The real faction marks are
  solid shapes, and thin line art read as generic and vanished at 58px across
  a table. Three things this costs:
  - Each faction is **one** `<path>` holding every subpath. `fillRule="evenodd"`
    applies within a path, never across sibling elements, so splitting them
    means holes stop being holes.
  - Rotated copies of a shape **must not overlap**. Under even-odd an overlap
    cancels to empty: it is what turned Mentak's three arrows into one small
    triangle and Crimson's two hooks into a squiggle. Keep n-fold arms clear
    of the middle.
  - `Sigil` still accepts `width` and ignores it. Call sites pass the old
    stroke weight and there was no reason to touch sixteen of them.
  Two drawing habits that kept producing the wrong mark:
  - **An evenly spaced radial star always reads as a snowflake**, whatever the
    point count. Nekro took three attempts; it only became a claw once the tip
    angles and lengths were made deliberately uneven and it got a stem.
  - **A yin-yang half needs its inner S to bulge one way and then the other.**
    Bulging the same way twice gives two D shapes, which is what Yin was.
  The faction each sigil depicts is on the TI4 wiki's Fourth Edition page,
  which lists all 30 with their symbols. Identifying them by eye from a
  tier-list screenshot put four of them on the wrong faction.
  Both `sigilfit.py` and `preview_crest.py` parse the SIGILS block by regex,
  so they assert the faction count — a format change used to leave them
  silently matching nothing and passing.
- **Seven sigils are traced from source art, not drawn.** Mahact, Yin, Muaat,
  Hacan, Argent, Nekro and Deepwrought were redrawn by hand four times and kept
  missing; tracing the reference silhouette got there in one pass. The method,
  if more ever need it:
  - Threshold to a mask, `cv2.findContours` with `RETR_CCOMP` so holes come
    back as a second level, `approxPolyDP` to simplify, fit to the viewBox.
  - **Discard any contour touching the crop edge.** A screenshot's own border
    traces as a full-box rectangle, and under even-odd a rectangle around
    everything inverts the lot. That was a white frame on half the set, and it
    also skewed the auto-fit so the real glyph came out small.
  - A transparent PNG beats a bigger screenshot. The alpha channel *is* the
    silhouette, so there is nothing to threshold and no background to bleed in.
  - Internal structure is usually a colour boundary, not a shape one. k-means
    on the glyph's own pixels separates it where luminance cannot — Saar's
    green arms and purple ground are the same brightness. Where even that
    fails, trace the outline and author the internals over it (Muaat's comma).
  - Contours come back as polygons, which look faceted on anything organic.
    Catmull-Rom through the traced points, emitted as cubics, rounds them off
    without moving a point.
  Crimson Rebellion, Last Bastion and Empyrean are still weak and still
  hand-drawn. The first two want source art; Empyrean is three colours stacked
  in one silhouette and tracing made it worse, so it needs drawing properly.
- **Touch targets meet 44px.** This is a tablet handed around a table, often
  by someone holding dice. `tools/scenarios/touch.js` holds the line. Where a
  tight look matters, the control keeps its visual size and the hit area grows
  around it — that is what the guidance is actually about.
- **Abandoning a game asks first.** Everything else in the app is undoable;
  that one is not, and it sat two taps from the board.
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
