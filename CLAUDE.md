# Extracomputer — working notes

A Twilight Imperium IV table console. Runs as a standalone web app on an iPad
in the middle of the table: faction draft, game tracker, archive.

Live at https://joakimca.github.io/ti4/ via GitHub Pages from `main`.

## Shape of the repo

```
src/app.jsx       the only source file. Edit this.
index.html        BUILD OUTPUT — never hand-edit, it is regenerated
icon.png          app icon (a warship cut out of a gold hex) — generated
icon-512.png      the same for the web manifest — generated
assets/           faction art, faction icons, webfonts — generated, committed
assets/brand/     the hex mark on its own, transparent — generated
assets/src/te/    Thunder's Edge art panels, the one hand-supplied source
vendor/           React 18 UMD, inlined into index.html at build time
tools/build.js    src/app.jsx + assets/ -> index.html
tools/assets.py   rebuilds assets/ from their sources (read its header)
tools/test.js     runs every scenario
tools/scenarios/  the test suite
tools/icon.js     renders the icon and the mark from one fragment shader
tools/shots.js    walks every screen in real Chrome and saves screenshots
tools/audit.js    measures touch targets and overflow in real Chrome
tools/snapshot.js dumps a battle frame as JSON
tools/preview.py  draws that frame, to judge battle mode without a browser
```

## Build and test

```
node tools/build.js           # regenerate index.html
node tools/build.js --check   # fail if index.html is stale, write nothing
node tools/test.js            # all scenarios (~159 assertions)
node tools/test.js ring dial  # just those
node tools/shots.js           # screenshots to /tmp/ti4-shots
                              #   --portrait --phone --draft --game --out DIR
node tools/audit.js           # 44px targets, overflow, no scrolling on iPads
node tools/icon.js            # re-render the icon (only when changing it)
```

Chrome and Playwright are in the sandbox, so `shots.js` is the way to look
at what you built: it runs the real page, animations and all, and prints any
console error. Read the PNGs it writes. Timing a still at a given millisecond
of an animation needs a small script of your own; `shots.js` shows the shape.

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
- **Factions are the real thing: official icons and the sheet art.** The
  hand-drawn sigils are gone. `Sigil` is now the faction's official icon as an
  `<img>`, haloed in the player's colour (dim/faint greys desaturate it
  instead); `Crest` sets the same icon in the hex plate, glowing in the house
  colour and rimmed in the player's plastic. `FactionArt` is the character
  painting off the back of each faction sheet; `FactionTile` frames it small
  with the icon, `HoloCard` frames it large with foil and finger-tilt.
  - Sources are in `tools/assets.py`'s header. All of them come from GitHub,
    the one host the sandbox reaches: the TTPG mod's sheet scans and the
    AsyncTI4 bot's icons. Thunder's Edge postdates the mod; its five panels
    came from screenshots and live in `assets/src/te/`. **Firmament's is
    soft** (542px source). Obsidian shares Firmament's entry.
  - Every sheet back shares one layout, so one `PANEL` fraction crops them
    all. Cover-fitting trims width evenly but height only from the bottom:
    the heads are at the top.
  - The build inlines everything as data URIs; at start-up `blobify` turns
    them into blob URLs, so the DOM holds short strings and each image
    decodes once however many places show it.
  - The webfonts are inlined too, subset to Latin. They used to come from
    Google Fonts, which meant fallback faces whenever the iPad was offline.
  - `scenarios/assets.js` fails if any faction lacks either image.
- **Touch targets meet 44px.** This is a tablet handed around a table, often
  by someone holding dice. `tools/scenarios/touch.js` holds the line. Where a
  tight look matters, the control keeps its visual size and the hit area grows
  around it — that is what the guidance is actually about.
- **Abandoning a game asks first.** Everything else in the app is undoable;
  that one is not, and it sat two taps from the board.
- **Starting a new game archives whatever it replaces**, marked unfinished so
  it counts toward time at the table but credits nobody with a win.

- **The turn card is the one thing that must be readable from across the
  table.** `centreCardLayout` gives it all the room the seats leave and the
  name is fitted to the width. Nothing that pops up in the action phase may
  cover it.
- **Premium here means dark and quiet.** Surfaces are near-black navy glass
  with a hairline edge and a soft black shadow; depth comes from lightness.
  No coloured glow, no neon border, no glossy or saturated fills: a version
  with those was rejected as looking like early-2000s Office. Strategy and
  player colours appear as numbers, thin marks, rims and faint tints. The
  character art is the only bright thing on a screen.
- **Art that is cropped is aimed at the eyes** (`EYES`, `facing`). Pass
  `aspect` to `FactionArt` whenever its frame is not portrait-shaped.
- **A tie on points goes to initiative order** (`standings`), in the summary
  and the archive alike. It used to go to whoever had spent the least time.
- **The phone is a layout, not a squeeze.** Under `NARROW` (640px) grids
  collapse, the top bar takes two rows, and under 520px the ring gives way to
  a banner and a turn-order list. `tools/audit.js` holds 393px.
- **On an iPad no phase scrolls**, with 8 players and the safe areas taken out.
  `useBox` measures the room the phase really has (never `innerHeight`: the top
  bar, safe areas, pause bar and victory banner all come out of it) and row
  heights are derived from it, down to 44px. `tools/audit.js` fails if a phase
  overruns. Setup may scroll at 5+ seats, so its Begin button is pinned.
- **Each stage of the draft keys its scroll container.** Unkeyed, React reuses
  the node and the dial opens scrolled out of view on a small screen.
- **The icon is one shape inside another**: a faceted gold hex with a warship
  cut out of it, flat on black. A rendered planet in a bevelled gold frame was
  rejected as ugly. Judge it at 60px and 29px, not at 1024. It is full bleed:
  iOS rounds the corners itself. The build stamps its URL with a content hash
  so a new one is actually fetched.

## Motion

The brief was premium and smooth. The rules that keep it that way:

- **Transform and opacity only**, so the GPU carries it and the galaxy
  keeps its frame rate. The one big layer is the reveal's rays; it is sized
  to what its mask shows (100vmax) because a 170vmax rotating layer is a
  60MB texture at 2x.
- **Press and ripple are one delegated listener** (`useTouchFeedback`), pure
  DOM, no React state. iOS ignores `:active` without a touch handler. The
  press uses the individual `scale` property so it composes with any inline
  `transform`, and the button transition list is `!important` because an
  inline `transition` would otherwise drop `scale` and make the press snap.
- **Screens change inside View Transitions** (`transition(update, kind)`,
  Safari 18+). The update is flushed with `ReactDOM.flushSync` so the browser
  can snapshot both sides. Only the `screen` layer is named: naming the
  galaxy would paint it *above* the root and hide the UI. Elsewhere, and in
  the test harness, `transition` is a plain call.
- **Between phases the top bar must not stir.** It used to be inside the picture
  that scaled and blurred, which read as the menu jumping. Phases do not use a
  View Transition at all now, only opacity. No blur in any transition, and no
  second entrance on a phase's panels.
- **Async navigation awaits first, then transitions.** Archiving an old game
  is async; the transition only wraps the synchronous swap.
- **The phase curtain goes quiet on undo/redo** (a timestamp, since an undo that
  does not change the phase never runs the effect that would clear a flag). An
  undone phase change takes its curtain down with it.
- **The draft reveal is one choreography** in CSS delays: veil, card rises
  face down, flips at 800ms, flare and sparks, icon stamps, name tracks in,
  Continue last. Tap anywhere but the card or button to skip (`.ti4-skip`
  zeroes the one-shot animations, not the infinite ones). Everything that
  waits in a delay must be invisible while it waits: a `from` keyframe with
  opacity is what `both` shows during the delay (that left a stray ring on
  the card back once).
- **The dial** pulls back before the throw, flickers each passing faction's
  icon through the hub, fades labels with speed, and flicks the needle on
  every slice boundary like a prize-wheel pawl.
- **The sky is stars, never clouds** (`paintDeepSky`): a band of tiny stars
  with dark lanes, painted once at the screen's own resolution on its own
  canvas behind the moving stars. Two versions of a painted nebula were tried
  and rejected as ugly and pixelated; do not bring one back.
- **A phase change is a journey, one thing at a time** (`travel`, `VOYAGE`):
  the phase fades out, the change happens while nothing shows, the title stands
  alone over the horizon, the new phase fades in. Grand but never stressful.
  Never let two of those overlap, and never let anything reverse direction:
  old and new crossing each other read as the screen hopping back and forth.
  A tap on the title skips it; undo before it has left calls it off; any other
  action first completes it. Reduced motion and the test harness change at once.
- **The sun on the horizon moves along with the phases**, dawn to dusk.
- **The stars glide, they do not warp** (`jump()`): one lap over five seconds,
  short trails that grow out of the star and back into it. They end where they
  began. Asking again mid-glide is ignored, or every star would snap back.
- **Screens move the way you go**: forward comes towards you, back recedes.
- **The turn travels.** A comet runs the ring from the last player to the next,
  and the seat lights as it lands (the ~450ms delay on `ti4-seat-on` and
  `ti4-shock-land` is that flight; change them together).
- **Things go where they went**: a picked strategy card is claimed by the
  player's crest flying to it (`fly`), numbers roll (`Roll`), and the status
  phase races the crests along the points track (`Race`).
- **A played strategy card is called out** (`CardSplash`) so the table knows
  to answer with the secondary. Not for Politics, which opens its own dialog,
  and never on undo (`steppingBack`).
- **The boot splash** is plain HTML and CSS in `tools/build.js`, up before the
  script parses. It never takes a tap and is gone inside 1.5s.
- **Sound is the draft's only**: synthesised ticks and a reveal chord, an
  `ambient` audio session so the silent switch mutes it, and a toggle on the
  dial screen remembered per device.
- **Reduced motion** collapses durations to 1ms and hides the decorative
  layers; layout and content are identical.
- **The draft asks before it is thrown away.** It has no undo and lives only
  in its screen, so Menu or Restart with picks made confirms first.

## Deploying

Commit and push to `main`; Pages redeploys itself in about a minute. On the
iPad, delete the home-screen tile and re-add it after a deploy — iOS caches
standalone web apps hard and will not refetch on its own.

## Unverified

Nothing here has been tested on a real iOS device from this sandbox. Layout,
geometry and logic are verified headlessly, and look and motion in desktop
Chrome via `shots.js`; frame rate on the iPad, the Add to Home Screen flow,
the wake lock inside the standalone shell, View Transitions (needs iPadOS 18),
the 3D card flip, and Web Audio's behaviour with the silent switch are not.
