import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";

/* ============================================================
   EXTRACOMPUTER — Twilight Imperium IV table console
   Faction draft, game tracker, and archive in one shell.
   Built for a shared iPad in the middle of the table.
   ============================================================ */

/* ---------- design tokens ---------- */
const T = {
  void: "#04060d",
  abyss: "#080e1a",
  hull: "rgba(13,21,38,0.80)",
  hullSolid: "#0d1526",
  hullUp: "rgba(17,28,49,0.86)",
  hullHi: "#16233c",
  edge: "rgba(201,162,75,0.16)",
  edgeUp: "rgba(201,162,75,0.36)",
  ice: "#eae5d6",
  dim: "#a3abbe",
  faint: "#7a839b",
  amber: "#c9a24b",
  amberHi: "#e9d191",
  amberLo: "#8a6d2e",
  label: "#b39350",
  energy: "#46d6e6",
  danger: "#d97a6a",
  warn: "#d8b45a",
  ok: "#7fb06a",
};

const DISPLAY = "'Cinzel', Georgia, 'Times New Roman', serif";
const BODY = "'Chakra Petch', 'Segoe UI', system-ui, -apple-system, sans-serif";
const MONO = "'JetBrains Mono', 'SFMono-Regular', Menlo, monospace";

/* ---------- factions ---------- */
const FACTIONS = [
  { id: "arborec", name: "The Arborec", short: "Arborec", exp: "base", c: "#3f5a2a" },
  { id: "letnev", name: "The Barony of Letnev", short: "Letnev", exp: "base", c: "#5a1f2a" },
  { id: "saar", name: "The Clan of Saar", short: "Saar", exp: "base", c: "#6a4a1f" },
  { id: "muaat", name: "The Embers of Muaat", short: "Muaat", exp: "base", c: "#7a2f1a" },
  { id: "hacan", name: "The Emirates of Hacan", short: "Hacan", exp: "base", c: "#8a6a1f" },
  { id: "sol", name: "The Federation of Sol", short: "Sol", exp: "base", c: "#2a4a7a" },
  { id: "creuss", name: "The Ghosts of Creuss", short: "Creuss", exp: "base", c: "#1f5a6a" },
  { id: "l1z1x", name: "The L1Z1X Mindnet", short: "L1Z1X", exp: "base", c: "#3a3f4a" },
  { id: "mentak", name: "The Mentak Coalition", short: "Mentak", exp: "base", c: "#6a5a2a" },
  { id: "naalu", name: "The Naalu Collective", short: "Naalu", exp: "base", c: "#4a6a2a" },
  { id: "nekro", name: "The Nekro Virus", short: "Nekro", exp: "base", c: "#4a1f1f" },
  { id: "norr", name: "Sardakk N'orr", short: "N'orr", exp: "base", c: "#5a2a1f" },
  { id: "jolnar", name: "The Universities of Jol-Nar", short: "Jol-Nar", exp: "base", c: "#2a3f6a" },
  { id: "winnu", name: "The Winnu", short: "Winnu", exp: "base", c: "#7a6a3a" },
  { id: "xxcha", name: "The Xxcha Kingdom", short: "Xxcha", exp: "base", c: "#2a6a5a" },
  { id: "yin", name: "The Yin Brotherhood", short: "Yin", exp: "base", c: "#6a2f5a" },
  { id: "yssaril", name: "The Yssaril Tribes", short: "Yssaril", exp: "base", c: "#4a5a24" },
  { id: "argent", name: "The Argent Flight", short: "Argent", exp: "pok", c: "#8a5a2a" },
  { id: "empyrean", name: "The Empyrean", short: "Empyrean", exp: "pok", c: "#5a2f6e" },
  { id: "mahact", name: "The Mahact Gene-Sorcerers", short: "Mahact", exp: "pok", c: "#6e3a1a" },
  { id: "naazrokha", name: "The Naaz-Rokha Alliance", short: "Naaz-Rokha", exp: "pok", c: "#3a5a4a" },
  { id: "nomad", name: "The Nomad", short: "Nomad", exp: "pok", c: "#2f5a6e" },
  { id: "titans", name: "The Titans of Ul", short: "Titans", exp: "pok", c: "#4a5a6a" },
  { id: "vuilraith", name: "The Vuil'raith Cabal", short: "Vuil'raith", exp: "pok", c: "#4a2a3a" },
  { id: "keleres", name: "The Council Keleres", short: "Keleres", exp: "codex", c: "#7a6a2a" },
  { id: "lastbastion", name: "Last Bastion", short: "Last Bastion", exp: "te", c: "#5a3a2a" },
  { id: "deepwrought", name: "The Deepwrought Scholarate", short: "Deepwrought", exp: "te", c: "#1f5a5a" },
  { id: "crimson", name: "The Crimson Rebellion", short: "Crimson Reb.", exp: "te", c: "#6e1f2a" },
  { id: "ralnel", name: "The Ral Nel Consortium", short: "Ral Nel", exp: "te", c: "#3a4a5a" },
  { id: "firmament", name: "The Firmament / The Obsidian", short: "Firmament", exp: "te", c: "#2a2a4a" },
];
const factionOf = (id) => FACTIONS.find((f) => f.id === id) || null;

const EXPANSIONS = [
  { key: "base", name: "Base Game", tag: "17 factions", locked: true },
  { key: "pok", name: "Prophecy of Kings", tag: "7 factions" },
  { key: "codex", name: "Codex · Keleres", tag: "1 faction" },
  { key: "te", name: "Thunder's Edge", tag: "5 factions" },
];
const EXP_SHORT = { base: "Base", pok: "PoK", codex: "Codex", te: "Thunder's Edge" };

/* ---------- plastic colours ---------- */
const COLORS = [
  { id: "red", name: "Red", hex: "#d8483c" },
  { id: "blue", name: "Blue", hex: "#3e8ad8" },
  { id: "green", name: "Green", hex: "#3fa96c" },
  { id: "yellow", name: "Yellow", hex: "#dfbe3c" },
  { id: "purple", name: "Purple", hex: "#9a62d6" },
  { id: "black", name: "Black", hex: "#7e8797" },
  { id: "orange", name: "Orange", hex: "#e08b3c" },
  { id: "pink", name: "Pink", hex: "#de79ae" },
];
const colorOf = (id) => COLORS.find((c) => c.id === id) || COLORS[5];

/* ---------- strategy cards ---------- */
const STRATEGIES = [
  { n: 1, name: "Leadership", hex: "#d24a3e" },
  { n: 2, name: "Diplomacy", hex: "#e08b3c" },
  { n: 3, name: "Politics", hex: "#dfc53c" },
  { n: 4, name: "Construction", hex: "#4fae5b" },
  { n: 5, name: "Trade", hex: "#3fb5a5" },
  { n: 6, name: "Warfare", hex: "#3e7fd2" },
  { n: 7, name: "Technology", hex: "#6a66d4" },
  { n: 8, name: "Imperial", hex: "#a95fd2" },
];

/* One line mark per card, drawn for this app in a 60-unit box. */
const STRATEGY_MARK = {
  1: <><path d="M10 42 7 19l12 9L30 11l11 17 12-9-3 23Z" /><path d="M13 50h34" /></>,
  2: <><circle cx="22" cy="30" r="13" /><circle cx="38" cy="30" r="13" /><path d="M30 6v7M30 47v7" /></>,
  3: <><path d="M8 22 30 9l22 13Z" /><path d="M15 27v17M25 27v17M35 27v17M45 27v17" /><path d="M9 50h42" /></>,
  4: <><path d="M30 8 50 19.500v21L30 52 10 40.500v-21Z" /><path d="M30 30v22M30 30 10 19.500M30 30l20-10.500" /></>,
  5: <><path d="M9 22h36M36 12l10 10-10 10" /><path d="M51 40H15M24 30 14 40l10 10" /></>,
  6: <><path d="M30 6 41 30l-4 16-7-6-7 6-4-16Z" /><path d="M41 30l10 12-14-1M19 30 9 42l14-1" /></>,
  7: <><ellipse cx="30" cy="30" rx="23" ry="9" /><ellipse cx="30" cy="30" rx="23" ry="9" transform="rotate(60 30 30)" /><ellipse cx="30" cy="30" rx="23" ry="9" transform="rotate(120 30 30)" /><circle cx="30" cy="30" r="3" fill="currentColor" /></>,
  8: <><path d="M30 6 51 18v24L30 54 9 42V18Z" /><path d="M30 17l3.800 8.700 9.400.9-7.100 6.300 2.100 9.300-8.200-4.900-8.200 4.900 2.100-9.300-7.100-6.300 9.400-.9Z" /></>,
};
function StrategyMark({ n, size = 40, color, width = 2.6, style, className }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} className={className} style={{ display: "block", flex: "none", color, overflow: "visible", ...style }} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{STRATEGY_MARK[n]}</g>
    </svg>
  );
}

/* ---------- checklists ---------- */
const STATUS_STEPS = [
  "Score 1 public and/or 1 secret objective",
  "Reveal the next public objective",
  "Draw 1 action card",
  "Remove command tokens from the board",
  "Gain 2 command tokens and redistribute",
  "Ready all cards",
  "Repair all units",
  "Return strategy cards",
];

const AGENDA_SECTIONS = [
  {
    title: "First agenda",
    steps: [
      "Speaker reveals the agenda",
      "Whens, afters, and discussion",
      "Vote in order, Speaker last",
      "Resolve the outcome, Speaker breaks ties",
    ],
  },
  {
    title: "Second agenda",
    steps: [
      "Speaker reveals the agenda",
      "Whens, afters, and discussion",
      "Vote in order, Speaker last",
      "Resolve the outcome, Speaker breaks ties",
    ],
  },
  { title: "Close the council", steps: ["Ready all planets, then return to the strategy phase"] },
];
const AGENDA_STEP_COUNT = AGENDA_SECTIONS.reduce((n, s) => n + s.steps.length, 0);

/* ---------- original faction sigils ----------
   Abstract marks drawn for this app. Not FFG artwork. */
/* ---------- faction art and icons ----------
   The official faction icons and the character painting off each faction
   sheet's back. tools/build.js inlines them as FACTION_ICON and FACTION_ART
   from assets/, which tools/assets.py generates. At start-up the data URIs
   become blob URLs: short attributes in the DOM, and one decoded image per
   faction however many places show it. */
function blobify(map) {
  const out = {};
  for (const k of Object.keys(map || {})) {
    out[k] = map[k];
    try {
      const comma = map[k].indexOf(",");
      const mime = map[k].slice(5, map[k].indexOf(";"));
      const bin = atob(map[k].slice(comma + 1));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      out[k] = URL.createObjectURL(new Blob([bytes], { type: mime }));
    } catch (e) { /* keep the data URI */ }
  }
  return out;
}
const FICON = blobify(typeof FACTION_ICON !== "undefined" ? FACTION_ICON : {});
const FART = blobify(typeof FACTION_ART !== "undefined" ? FACTION_ART : {});
const ART_RATIO = 520 / 808;
/* Mecatol in its gold hex: the app icon, cut out. Rendered by tools/icon.js. */
const MARK = blobify(typeof BRAND_MARK !== "undefined" ? { mark: BRAND_MARK } : {}).mark;

/* Decoded copies for the dial, which draws on a canvas. Created lazily so a
   headless test never constructs an Image. */
const ICON_IMG = {};
function iconImage(id, onload) {
  const src = id === "mark" ? MARK : FICON[id];
  if (typeof Image === "undefined" || !src) return null;
  let im = ICON_IMG[id];
  if (!im) {
    im = new Image();
    im.decoding = "async";
    im.src = src;
    ICON_IMG[id] = im;
  }
  if (!(im.complete && im.naturalWidth) && onload) im.addEventListener("load", onload, { once: true });
  return im.complete && im.naturalWidth ? im : null;
}

/* The faction's icon. `color` is the player's plastic: it reads as a soft
   halo, so a row of icons still says who is who. Muted colours (the dim and
   faint greys used for "not chosen") desaturate it instead. `width` is a
   leftover from the drawn sigils' stroke weight, accepted and ignored. */
function Sigil({ id, size = 40, color, width, style }) {
  const src = FICON[id];
  const muted = color === T.dim || color === T.faint;
  const glow = color && !muted && /^#/.test(color)
    ? `drop-shadow(0 0 ${Math.max(1.5, size * 0.09).toFixed(1)}px ${hexA(color, 0.75)})`
    : "none";
  if (!src) {
    return <span aria-hidden="true" style={{ display: "block", flex: "none", width: size, height: size, borderRadius: 99, border: `1px dashed ${T.faint}`, ...style }} />;
  }
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size}
      height={size}
      style={{
        display: "block", flex: "none", width: size, height: size, objectFit: "contain",
        filter: muted ? "grayscale(1) brightness(0.8)" : glow,
        opacity: muted && color === T.faint ? 0.6 : 1,
        transition: "filter 240ms, opacity 240ms",
        ...style,
      }}
    />
  );
}

/* The character painting off a faction's sheet. */
/* Where the eyes are in each painting, as a fraction of its height. A frame
   that is not the painting's own shape has to crop it, and a crop without a
   face in it is just texture. */
const EYES = {
  arborec: 0.3, argent: 0.19, creuss: 0.22, crimson: 0.27, deepwrought: 0.29, empyrean: 0.2, firmament: 0.35, hacan: 0.2,
  jolnar: 0.16, keleres: 0.11, l1z1x: 0.21, lastbastion: 0.21, letnev: 0.21, mahact: 0.19, mentak: 0.12, muaat: 0.22,
  naalu: 0.12, naazrokha: 0.21, nekro: 0.55, nomad: 0.15, norr: 0.36, ralnel: 0.26, saar: 0.17, sol: 0.22, titans: 0.14,
  vuilraith: 0.34, winnu: 0.14, xxcha: 0.3, yin: 0.15, yssaril: 0.25,
};
/* background-position that puts the eyes `at` that far down a frame of the
   given width/height, without ever pulling the painting off its edges */
function facing(id, aspect, at = 0.42) {
  const tall = aspect * (808 / 520);
  if (tall <= 1.001) return "center top";
  return `center ${(100 * clamp((at - (EYES[id] || 0.2) * tall) / (1 - tall), 0, 1)).toFixed(1)}%`;
}

function FactionArt({ id, style, className, dim, aspect }) {
  const src = FART[id];
  return (
    <div
      className={className}
      aria-hidden="true"
      style={{
        backgroundColor: (factionOf(id) || {}).c || T.hullSolid,
        backgroundImage: src ? `url("${src}")` : undefined,
        backgroundSize: "cover", backgroundPosition: aspect ? facing(id, aspect) : "center top",
        filter: dim ? "grayscale(0.85) brightness(0.55)" : undefined,
        ...style,
      }}
    />
  );
}

/* ============================================================
   CREST
   The faction icon set into a hex badge, in the board's own tile shape.
   The plate glows in the faction's house colour, the rim is the player's
   plastic, so a crest says who AND what at a glance. A plain Sigil is
   still the right call anywhere small or dense; the crest is for the
   places the eye actually lands.
   ============================================================ */
const HEX_PTS = (r, cx = 50, cy = 50) =>
  [90, 150, 210, 270, 330, 30]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(2)},${(cy + r * Math.sin(t)).toFixed(2)}`;
    })
    .join(" ");

const CREST_PLATE = 40;   // plate circumradius, in the 0-100 viewBox
const CREST_RING = 48;    // the state ring that sits outside it
const CREST_ICON = 54;    // icon box, inside the plate's 69-unit inscribed width

function Crest({ factionId, color, size = 56, state, dim, style, progress }) {
  const f = factionOf(factionId);
  const house = (f && f.c) || "#2a3a52";
  const rim = color || T.amber;
  const gid = `crest-${factionId || "x"}`;
  const plate = HEX_PTS(CREST_PLATE);
  const src = FICON[factionId];
  const io = 50 - CREST_ICON / 2;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{ display: "block", flex: "none", opacity: dim ? 0.45 : 1, overflow: "visible", transition: "opacity 240ms", ...style }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gid} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={house} stopOpacity="0.9" />
          <stop offset="60%" stopColor={house} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#04070e" stopOpacity="0.98" />
        </radialGradient>
      </defs>

      {/* time running, traced once around the outside: gold, then red as it
          reaches the nudge */}
      {progress != null && (
        <polygon
          points={HEX_PTS(57)} pathLength="1"
          fill="none" stroke={progress >= 1 ? T.danger : progress > 0.8 ? "#e08b3c" : T.amberHi} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"
          strokeDasharray="1 1" strokeDashoffset={1 - clamp(progress, 0.0001, 1)}
          style={{ transition: "stroke-dashoffset 600ms linear, stroke 900ms" }}
        />
      )}
      {/* whose turn it is, in the same shape language as the plate */}
      {state === "active" && (
        <polygon
          className="ti4-ring-pulse"
          points={HEX_PTS(CREST_RING)}
          fill="none" stroke={T.amber} strokeWidth="3" strokeLinejoin="round"
        />
      )}
      {state === "next" && (
        <polygon
          className="ti4-ring-march"
          points={HEX_PTS(CREST_RING)}
          fill="none" stroke={T.amber} strokeWidth="2.5" strokeLinejoin="round"
          strokeDasharray="7 6" opacity="0.7"
        />
      )}

      <polygon points={plate} fill="#04070e" />
      <polygon points={plate} fill={`url(#${gid})`} />
      {/* rim, in the player's plastic */}
      <polygon points={plate} fill="none" stroke={rim} strokeWidth="3.5" strokeLinejoin="round" opacity="0.92" />
      {/* a light catching the top edge, so the plate reads as material */}
      <polyline
        points={plate.split(" ").slice(0, 3).join(" ")}
        fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.2"
      />

      {src
        ? <image href={src} x={io} y={io} width={CREST_ICON} height={CREST_ICON} preserveAspectRatio="xMidYMid meet" style={dim ? { filter: "grayscale(1)" } : undefined} />
        : <circle cx="50" cy="50" r="14" fill="none" stroke={T.faint} strokeDasharray="4 4" />}
    </svg>
  );
}

/* ---------- helpers ---------- */
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* The window's size, live. Below NARROW the layout is a phone's: the table
   uses an iPad, but someone always has the archive open on their phone. */
const NARROW = 640;
const viewport = () => ({
  w: (typeof window !== "undefined" && window.innerWidth) || 1180,
  h: (typeof window !== "undefined" && window.innerHeight) || 820,
});
function useViewport() {
  const [v, setV] = useState(viewport);
  useEffect(() => {
    const on = () => setV((o) => { const n = viewport(); return n.w === o.w && n.h === o.h ? o : n; });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
}

/* The room a screen really has, measured before the first paint so nothing is
   drawn at a guess and then moved. The window's own height will not do: the
   top bar, the safe areas and a victory banner all come out of it. */
function useBox() {
  const ref = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const b = el.getBoundingClientRect();
      const w = el.offsetWidth || b.width, h = el.offsetHeight || b.height;
      setBox((o) => (o.w === w && o.h === h ? o : { w, h }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box];
}

/* Signals to the sky and the motion layer. None of it is game state, so it
   lives outside React and outside undo:
     warp   when the stars were last asked to jump
     back   when undo or redo last ran, so motion can run in reverse
     veils  how many modals are open; the sky idles behind them */
const Stage = { warp: 0, back: 0, veils: 0 };
const jump = () => { Stage.warp = Date.now(); };
const steppingBack = () => Date.now() - Stage.back < 600;

/* A player who never typed a name is called by their faction, so the line
   under the name spells the faction out rather than saying it twice. */
const factionLine = (p) => {
  const f = factionOf(p.factionId);
  return !f ? "" : f.short === p.name ? f.name : f.short;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function fmtClock(ms) {
  if (!ms || ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

function fmtLong(ms) {
  const s = Math.floor((ms || 0) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/* Space reserved around the action-phase ring so a seat chip can never
   reach the top bar. The chip is 114 wide and ~99 tall, but the Speaker
   badge hangs 8px above the circle, so the top needs more than the rest. */
const CHIP_W = 116;
const CHIP_H = 132;                     // sigil, name, strategy cubes, VP, status pill
const SPEAKER_OVERHANG = 18;            // the SPEAKER pill sits above the sigil
const SEAT_PAD_TOP = CHIP_H / 2 + SPEAKER_OVERHANG + 8;    // 92
const SEAT_PAD_BOTTOM = 16;             // seats never reach the bottom of the ring now
const SEAT_PAD_X = CHIP_W / 2 + 9;                         // 67

/* Seats sit on the upper half of the ring, in turn order: first to act on
   the left, last on the right. Spacing is even horizontally rather than by
   angle, because equal angles bunch the ends together and the left-to-right
   reading is the whole point. The lower half of the ellipse stays scenery. */
function seatSlots(n) {
  if (n <= 1) return [{ x: 50, y: 0 }];
  return Array.from({ length: n }, (_, i) => {
    const u = -1 + (2 * i) / (n - 1);        // -1 at the left edge, +1 at the right
    return { x: 50 + 50 * u, y: 50 - 50 * Math.sqrt(Math.max(0, 1 - u * u)) };
  });
}

/* Eight chips will not fit side by side on a narrow window, so shrink them
   to whatever room the run leaves — down to the point where the names stop
   being readable, and no further. */
const SEAT_MIN_SCALE = 0.72;
function seatScale(ringW, n) {
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  if (n <= 1) return 1;
  return clamp(iw / (n - 1) / (CHIP_W + 6), SEAT_MIN_SCALE, 1);
}

/* Below that floor the chips would overlap, so the ring is dropped
   altogether and the turn-order strip carries the round on its own. */
function ringFits(ringW, n) {
  if (ringW < 520) return false;      // a phone: the card would cover the seats
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  if (n <= 1) return true;
  return iw / (n - 1) >= CHIP_W * seatScale(ringW, n);
}

/* The card says whose turn it is, and it is read from the far side of the
   table, so it takes all the room the seats leave: every width is tried,
   the seats above that width say how high it may reach, and the biggest
   card wins. `y` is its centre, in pixels down the ring's inner box. */
const CHIP_HALF_H = CHIP_H / 2;
const CARD_GAP = 18;
const CARD_MIN_H = 150;
const CARD_MAX = { w: 820, h: 400 };
const CARD_WIDEST = 2.3;                // width over height; wider reads as a strip
const BANNER_TIER = { mode: "banner", w: 0, h: 0, y: 0 };

function centreCardLayout(ringW, ringH, seats) {
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  const ih = Math.max(40, ringH - SEAT_PAD_TOP - SEAT_PAD_BOTTOM);
  const n = Math.max(3, seats || 6);
  if (!ringFits(ringW, n)) return BANNER_TIER;
  const sc = seatScale(ringW, n);
  const floor = ih - 4;
  let best = null;
  for (let w = Math.min(CARD_MAX.w, ringW - 48); w >= 300; w -= 10) {
    let top = 0;
    for (const slot of seatSlots(n)) {
      const dx = Math.abs(slot.x - 50) / 100 * iw;
      if (dx >= (CHIP_W * sc) / 2 + w / 2 + CARD_GAP) continue;
      top = Math.max(top, (slot.y / 100) * ih + CHIP_HALF_H * sc + CARD_GAP);
    }
    const h = Math.min(floor - top, w / 1.7, CARD_MAX.h);
    if (h < CARD_MIN_H) continue;
    const used = Math.min(w, h * CARD_WIDEST);
    if (!best || used * h > best.w * best.h) best = { mode: "centre", w: Math.round(used), h: Math.floor(h), y: (top + floor) / 2 };
  }
  /* Nothing fits inside the ring. Move the active player to a bar
     under it rather than letting the card sit on top of the seats. */
  return best || BANNER_TIER;
}

const picksPerPlayer = (count) => (count <= 4 ? 2 : 1);

function initiativeOf(state, playerId) {
  if (state.zeroTokenId === playerId) return 0;
  const cards = Object.entries(state.cards)
    .filter(([, c]) => c.ownerId === playerId)
    .map(([n]) => Number(n));
  return cards.length ? Math.min(...cards) : 99;
}

function initiativeOrder(state) {
  return [...state.players]
    .map((p) => ({ p, init: initiativeOf(state, p.id) }))
    .sort((a, b) => a.init - b.init || a.p.seat - b.p.seat)
    .map((x) => x.p);
}

function speakerOrder(state) {
  const idx = state.players.findIndex((p) => p.id === state.speakerId);
  const start = idx < 0 ? 0 : idx;
  return state.players.map((_, i) => state.players[(start + i) % state.players.length]);
}

/* Argent Flight's Zeal puts them first; the Speaker always votes last. */
function voteOrder(state) {
  const ring = speakerOrder(state);
  const speaker = ring[0];
  let order = [...ring.slice(1), speaker];
  const argent = state.players.find((p) => p.factionId === "argent");
  if (argent) order = [argent, ...order.filter((p) => p.id !== argent.id)];
  return order;
}

const freshCards = () =>
  STRATEGIES.reduce((acc, s) => {
    acc[s.n] = { ownerId: null, tg: 0, used: false };
    return acc;
  }, {});
/* ============================================================
   GALAXY
   A spiral drawn once to offscreen buffers, then rotated a
   fraction of a degree per frame with differential rotation, so
   the core drifts faster than the rim the way a real disc does.

   Three things react to the game on top of that:

   HEAT. Two nebula layers are pre-rendered, a cold one always
   present and a hot one that fades up as rounds pass. Nothing is
   redrawn on a round change, so it is a slow ramp rather than a
   jump, and the hot layer turns faster so the arms shear apart
   over a game.

   WAR. From about round two, fleets find each other out in the
   disc: two knots of ships close, trade tracer fire, and someone
   stops existing. Engagements sit in the outer disc away from
   the centre panel, rotate with the stars so they belong to the
   sky rather than the screen, and get more frequent as the heat
   rises. Everything is drawn at a fraction of the brightness of
   the UI, because this is scenery, not a second thing to watch.

   VICTORY. Scoring a point sends a shockwave out from the core
   in that player's plastic colour.
   ============================================================ */
function hexToRgb(hex) {
  const h = String(hex).replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* ============================================================
   BATTLE MODE
   The quiet skirmishes in the sky, scaled up to a war: the same
   pinpoint ships, thin tracers and soft flashes, but thousands of
   them, with two lines of capital ships trading slow lances of
   light across the whole screen.

   It is paced to feel epic rather than frantic. Fighters take the
   better part of a minute to circle a furball, tracers crawl across
   the gap, and a capital ship goes down perhaps once a minute in a
   slow bloom. Purely visual, and entirely optional.

   The simulation is plain data, kept apart from the drawing, so it
   can be exercised headlessly. Every list has a hard cap so a six
   hour session can never pile up.
   ============================================================ */
function makeBattle(W, H) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const st = {
    anchors: [], fighters: [], bySide: [], caps: [], beams: [], tracers: [], booms: [], sparks: [],
    t: 0, tracerAcc: 0, kills: 0, capKills: 0,
  };

  const A = clamp(Math.round((W * H) / 110000), 5, 9);
  for (let i = 0; i < A; i++) {
    st.anchors.push({
      bx: rnd(0.12, 0.88), by: rnd(0.14, 0.86), ax: rnd(0.04, 0.1), ay: rnd(0.04, 0.09),
      /* a furball wanders its patch of sky over several minutes */
      fx: rnd(0.000012, 0.00003), fy: rnd(0.000014, 0.000034), ph: rnd(0, 6.283),
      size: rnd(80, 170), x: 0, y: 0,
    });
    st.bySide.push([[], []]);
  }

  const N = clamp(Math.round((W * H) / 480), 600, 2400);
  for (let i = 0; i < N; i++) {
    const side = i & 1;
    /* pairs share a furball, so every furball holds both sides. Using
       i % A directly correlates with i & 1 whenever A is even, which
       left each furball single-sided with nobody to fight. */
    const a = (i >> 1) % A;
    st.fighters.push({
      side, a, r: rnd(0.2, 1), th: rnd(0, 6.283),
      /* opposite sides circle the same furball in opposite directions,
         taking 30 to 60 seconds for a lap: two forces sliding through
         each other, not a swarm of flies */
      w: (side ? -1 : 1) * rnd(0.0001, 0.0002),
      ph: rnd(0, 6.283), wob: rnd(0.08, 0.22),
      x: 0, y: 0, dead: 0,
    });
    st.bySide[a][side].push(st.fighters[i]);
  }

  const mkCap = (kind, side, lo, hi) => ({
    kind, side, hx: rnd(lo, hi), hy: rnd(0.08, 0.92), amp: rnd(0.008, 0.025),
    f: rnd(0.00002, 0.00005), ph: rnd(0, 6.283), x: 0, y: 0,
    next: rnd(3000, 16000), dead: 0, doomAt: 0, since: -99999,
  });
  const nD = clamp(Math.round(W / 120), 5, 12);
  const nWS = W > 900 ? 3 : 2;
  for (let side = 0; side < 2; side++) {
    const lo = side ? 0.66 : 0.04, hi = side ? 0.96 : 0.34;   // two lines facing each other
    for (let k = 0; k < nD; k++) st.caps.push(mkCap("dread", side, lo, hi));
    for (let k = 0; k < nWS; k++) st.caps.push(mkCap("sun", side, lo, hi));
  }

  function step(dt, bm) {
    st.t += dt;
    const t = st.t;

    for (const a of st.anchors) {
      a.x = (a.bx + Math.sin(t * a.fx + a.ph) * a.ax) * W;
      a.y = (a.by + Math.cos(t * a.fy + a.ph * 1.3) * a.ay) * H;
    }

    for (const f of st.fighters) {
      if (f.dead > 0) { f.dead -= dt; continue; }
      const a = st.anchors[f.a];
      f.th += f.w * dt;
      const R = f.r * a.size;
      f.x = a.x + Math.cos(f.th) * R + Math.sin(f.th * 2.3 + f.ph) * R * f.wob;
      f.y = a.y + Math.sin(f.th) * R * 0.62 + Math.cos(f.th * 1.7 + f.ph) * R * f.wob * 0.8;
    }

    /* gunfire: a slow bolt crosses from one fighter to an enemy in the
       same furball, about six a second across the whole screen */
    st.tracerAcc += dt * 0.006 * bm;
    while (st.tracerAcc >= 1) {
      st.tracerAcc -= 1;
      const f = st.fighters[(Math.random() * st.fighters.length) | 0];
      if (f.dead > 0) continue;
      const foes = st.bySide[f.a][1 - f.side];
      const g = foes[(Math.random() * foes.length) | 0];
      if (!g || g.dead > 0) continue;
      st.tracers.push({ from: f, to: g, born: t, life: rnd(1100, 1800), side: f.side });
    }

    /* a bolt that arrives sometimes finds its mark */
    const flying = [];
    for (const tr of st.tracers) {
      if (t - tr.born < tr.life) { flying.push(tr); continue; }
      const g = tr.to;
      if (g.dead <= 0 && Math.random() < 0.22) {
        st.booms.push({ x: g.x, y: g.y, born: t, life: rnd(1000, 1700), size: rnd(3, 7), cap: 0.55 });
        if (Math.random() < 0.5) {
          st.sparks.push({ x: g.x, y: g.y, vx: rnd(-0.008, 0.008), vy: rnd(-0.008, 0.008), born: t, life: rnd(1400, 2400) });
        }
        g.dead = rnd(5000, 11000);   // a replacement flies in after a while
        g.th = rnd(0, 6.283);
        g.r = rnd(0.2, 1);
        st.kills++;
      }
    }
    st.tracers = flying;

    for (const c of st.caps) {
      if (c.doomAt && t >= c.doomAt) {
        c.dead = rnd(18000, 34000);
        c.doomAt = 0;
      }
      if (c.dead > 0) {
        c.dead -= dt;
        if (c.dead <= 0) { c.hy = rnd(0.08, 0.92); c.since = t; }  // warps back in, fading up
        continue;
      }
      c.x = (c.hx + Math.sin(t * c.f + c.ph) * c.amp) * W;
      c.y = (c.hy + Math.cos(t * c.f * 0.7 + c.ph) * c.amp * 0.6) * H;

      if (t > c.next && bm > 0.2 && !c.doomAt) {
        const foes = st.caps.filter((o) => o.side !== c.side && o.dead <= 0 && !o.doomAt);
        if (foes.length) {
          const shots = c.kind === "sun" ? 3 : 1;
          for (let k = 0; k < shots; k++) {
            const tgt = foes[(Math.random() * foes.length) | 0];
            const delay = k * rnd(500, 1000);            // a war sun's volley rolls out, lance by lance
            /* The bolt is a slug of light that crosses the gap; it arrives
               exactly when the hit lands, so impact and flash line up. */
            const travel = rnd(1100, 1700);
            const hitAt = t + delay + travel;
            st.beams.push({
              from: c, to: tgt, ox: rnd(-10, 10), oy: rnd(-7, 7),
              born: t + delay, life: travel, side: c.side, heavy: c.kind === "sun",
            });
            st.booms.push({
              x: tgt.x + rnd(-6, 6), y: tgt.y + rnd(-5, 5), born: hitAt,
              life: rnd(1400, 2200), size: c.kind === "sun" ? rnd(10, 16) : rnd(7, 11), cap: 0.6,
            });
            /* now and then a lance breaks a capital ship */
            if (!tgt.doomAt && Math.random() < (c.kind === "sun" ? 0.012 : 0.005)) {
              tgt.doomAt = hitAt + 250;
              st.booms.push({
                x: tgt.x, y: tgt.y, born: hitAt + 250, life: rnd(4200, 6000),
                size: tgt.kind === "sun" ? rnd(46, 64) : rnd(30, 42), ring: true, cap: 0.8,
              });
              for (let k2 = 0; k2 < 8; k2++) {
                st.sparks.push({
                  x: tgt.x, y: tgt.y, vx: rnd(-0.02, 0.02), vy: rnd(-0.02, 0.02),
                  born: hitAt + 250, life: rnd(2600, 4200),
                });
              }
              st.capKills++;
            }
          }
        }
        c.next = t + (c.kind === "sun" ? rnd(12000, 26000) : rnd(9000, 20000)) / Math.max(0.5, bm);
      }
    }

    st.beams = st.beams.filter((b) => t - b.born < b.life);
    st.booms = st.booms.filter((b) => t - b.born < b.life);
    for (const sp of st.sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; }
    st.sparks = st.sparks.filter((sp) => t - sp.born < sp.life);

    if (st.tracers.length > 60) st.tracers.splice(0, st.tracers.length - 60);
    if (st.booms.length > 70) st.booms.splice(0, st.booms.length - 70);
    if (st.sparks.length > 160) st.sparks.splice(0, st.sparks.length - 160);
    if (st.beams.length > 40) st.beams.splice(0, st.beams.length - 40);
  }

  return { st, step };
}

/* ---------- the deep sky ----------
   What a long exposure shows: a band of very many, very small stars, with
   dark lanes through it, on a sky that is almost black. No clouds and no
   colour of its own. It is painted once at the screen's own resolution, one
   star to a pixel, so it can never look soft or blocky, and it sits on its
   own canvas behind the moving stars and is never redrawn. */
const WARP_MS = 5000;
function paintDeepSky(cv) {
  const c = cv && cv.getContext && cv.getContext("2d");
  if (!c || !c.createImageData) return;
  const rect = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.width = Math.max(1, Math.round(rect.width * dpr));
  const H = cv.height = Math.max(1, Math.round(rect.height * dpr));
  const rnd = seeded("mecatol");

  /* value noise on a table: quick, and the same sky every time */
  const tab = new Float32Array(65536);
  for (let i = 0; i < tab.length; i++) tab[i] = rnd();
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8, x0 = xi & 255, x1 = (xi + 1) & 255;
    const a = tab[y0 + x0] + (tab[y0 + x1] - tab[y0 + x0]) * fx;
    const b = tab[y1 + x0] + (tab[y1 + x1] - tab[y1 + x0]) * fx;
    return a + (b - a) * fy;
  };
  const fbm = (x, y) => 0.5 * noise(x, y) + 0.27 * noise(x * 2.1 + 9, y * 2.1 + 4) + 0.15 * noise(x * 4.3 + 2, y * 4.3 + 17) + 0.08 * noise(x * 8.7 + 31, y * 8.7 + 5);

  /* the band runs corner to corner; `across` is the distance from its spine */
  const D = Math.hypot(W, H), A = -0.42, ca = Math.cos(A), sa = Math.sin(A);
  const band = (x, y) => {
    const u = ((x - W / 2) * ca + (y - H * 0.46) * sa) / D, v = (-(x - W / 2) * sa + (y - H * 0.46) * ca) / D;
    const across = v + (fbm(u * 5 + 40, 3) - 0.5) * 0.10;
    const body = Math.exp(-(across * across) / 0.013);
    const lane = Math.exp(-Math.pow((across + 0.012) / 0.022, 2)) * clamp((fbm(u * 9 + 3, v * 16 + 8) - 0.34) * 4, 0, 1);
    return { body: body * (0.35 + 1.1 * fbm(u * 8 + 11, v * 8 + 21)), lane };
  };

  /* the light between the stars: small, smooth and dithered, then scaled up */
  const gw = 240, gh = Math.max(1, Math.round((gw * H) / W));
  const g = document.createElement("canvas");
  g.width = gw; g.height = gh;
  const gc = g.getContext("2d");
  const im = gc.createImageData(gw, gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const b = band((i / gw) * W, (j / gh) * H), l = b.body * (1 - 0.8 * b.lane), o = (j * gw + i) * 4;
    im.data[o] = 5 + 17 * l + rnd(); im.data[o + 1] = 7 + 20 * l + rnd(); im.data[o + 2] = 14 + 30 * l + rnd(); im.data[o + 3] = 255;
  }
  gc.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(g, 0, 0, W, H);

  /* the stars themselves, most of them barely there */
  const tries = Math.round((W * H) / 58);
  for (let i = 0; i < tries; i++) {
    const x = rnd() * W, y = rnd() * H, b = band(x, y);
    if (rnd() > 0.05 + 0.75 * b.body * (1 - 0.92 * b.lane)) continue;
    const m = Math.pow(rnd(), 7);                        // many faint, few bright
    const t = rnd();
    c.fillStyle = `rgba(${t < 0.2 ? "255,226,190" : t < 0.45 ? "196,214,255" : "232,236,246"},${0.09 + 0.6 * m})`;
    const d = m > 0.5 ? dpr : m > 0.12 ? Math.max(1, dpr * 0.75) : 1;
    c.fillRect(Math.round(x), Math.round(y), d, d);
  }

  /* a breath of grain, which is what keeps dark gradients from banding */
  const t = document.createElement("canvas");
  t.width = t.height = 192;
  const tc = t.getContext("2d"), ti = tc.createImageData(192, 192);
  for (let i = 0; i < ti.data.length; i += 4) { ti.data[i] = ti.data[i + 1] = ti.data[i + 2] = rnd() * 255; ti.data[i + 3] = 7; }
  tc.putImageData(ti, 0, 0);
  c.fillStyle = c.createPattern(t, "repeat");
  c.fillRect(0, 0, W, H);
}

function Galaxy({ moving = true, intensity = 0, pulse = null, slow = false, battle = false }) {
  const ref = useRef(null);
  const deep = useRef(null);
  const live = useRef({ heat: 0, slow: false, pulse: null });
  live.current.heat = clamp(intensity, 0, 1);
  live.current.slow = !!slow;
  live.current.pulse = pulse;
  live.current.battle = !!battle;

  const reduceMotion = typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stillKey = moving && !reduceMotion ? "live" : battle ? "still-battle" : "still";

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = moving && !reduce;

    let raf = 0;
    let W = 0, H = 0, DPR = 1, R = 1;
    let stars = [], fights = [], waves = [];
    let skyTimer = 0;
    let warpAt = 0, warpSeen = Stage.warp, skip = 0;
    let spin = 0, last = 0, rate = 1;
    let heat = live.current.heat;
    let nextFight = 0;
    let seenPulse = null;
    /* battle mode eases in and out rather than snapping; the simulation is
       only created once it is wanted and thrown away once it has faded */
    let bmix = live.current.battle ? 1 : 0;
    let battleSim = null;
    let boomSprite = null;

    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    function makeBoomSprite() {
      const size = 128;
      const off = document.createElement("canvas");
      off.width = size; off.height = size;
      const o = off.getContext("2d");
      if (!o) return null;
      const g = o.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(255,236,196,1)");
      g.addColorStop(0.4, "rgba(255,168,92,0.5)");
      g.addColorStop(1, "rgba(255,140,60,0)");
      o.fillStyle = g;
      o.fillRect(0, 0, size, size);
      return off;
    }

    /* A capital ship at this distance is a light, not a silhouette:
       a soft glow in its side's colour around a bright core. */
    function makeHalo(rgb) {
      const size = 64;
      const off = document.createElement("canvas");
      off.width = size; off.height = size;
      const o = off.getContext("2d");
      if (!o) return null;
      const g = o.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, `rgba(${rgb},0.9)`);
      g.addColorStop(0.28, `rgba(${rgb},0.34)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      o.fillStyle = g;
      o.fillRect(0, 0, size, size);
      return off;
    }
    let halos = null;

    function drawCapital(c, bm, t) {
      const fadeUp = clamp((t - c.since) / 2500, 0, 1);
      const a = bm * fadeUp;
      if (a < 0.01) return;
      const halo = halos && halos[c.side];
      const core = c.side ? "248,214,168" : "206,228,252";
      ctx.globalCompositeOperation = "lighter";
      if (c.kind === "sun") {
        /* a war sun: a round glow, a steady core, one faint ring */
        if (halo) { ctx.globalAlpha = 0.55 * a; ctx.drawImage(halo, c.x - 12, c.y - 12, 24, 24); }
        ctx.globalAlpha = a;
        ctx.fillStyle = `rgba(${core},0.95)`;
        ctx.beginPath(); ctx.arc(c.x, c.y, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(${core},0.16)`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 3.4, -0.35, 0, Math.PI * 2); ctx.stroke();
      } else {
        /* a dreadnought: a longer glow with a short bright spine,
           lying along the line of battle, facing the enemy */
        if (halo) { ctx.globalAlpha = 0.5 * a; ctx.drawImage(halo, c.x - 11, c.y - 4.5, 22, 9); }
        ctx.globalAlpha = a;
        const dir = c.side ? -1 : 1;
        ctx.strokeStyle = `rgba(${core},0.85)`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(c.x - 3.5 * dir, c.y); ctx.lineTo(c.x + 3.5 * dir, c.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function drawBattle(bm) {
      const st = battleSim.st;
      const t = st.t;

      /* Bolts crossing between the lines. Drawn as a short travelling slug
         with a fading tail, never as a line joining both ships: a lit line
         across the whole screen is one hard geometric stroke worth hundreds
         of fighters of ink, and it flattened everything else. */
      ctx.globalCompositeOperation = "lighter";
      for (const b of st.beams) {
        const e = (t - b.born) / b.life;
        if (e < 0 || e > 1) continue;
        const x1 = b.from.x, y1 = b.from.y, x2 = b.to.x + b.ox, y2 = b.to.y + b.oy;
        const dx = x2 - x1, dy = y2 - y1, m = Math.hypot(dx, dy) || 1;
        const hx = x1 + dx * e, hy = y1 + dy * e;
        const len = Math.min(b.heavy ? 86 : 58, m * 0.2);
        const tx = hx - (dx / m) * len, ty = hy - (dy / m) * len;
        /* quick to light, quick to go dark at impact */
        const env = Math.min(1, e * 7) * Math.min(1, (1 - e) * 6) * bm;
        if (env <= 0.01) continue;
        const glow = b.side ? "255,170,110" : "150,205,255";
        const core = b.side ? "255,226,196" : "216,238,255";
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, `rgba(${glow},0)`);
        g.addColorStop(0.65, `rgba(${glow},${0.1 * env})`);
        g.addColorStop(1, `rgba(${glow},${0.2 * env})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = b.heavy ? 4.5 : 3;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();

        const gc = ctx.createLinearGradient(tx, ty, hx, hy);
        gc.addColorStop(0, `rgba(${core},0)`);
        gc.addColorStop(0.78, `rgba(${core},${0.26 * env})`);
        gc.addColorStop(1, `rgba(${core},${0.6 * env})`);
        ctx.strokeStyle = gc;
        ctx.lineWidth = b.heavy ? 1.5 : 1;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.lineCap = "butt";
      }
      ctx.globalCompositeOperation = "source-over";

      for (const c of st.caps) if (c.dead <= 0) drawCapital(c, bm, t);

      /* thousands of fighters as pinpoints, in the same colours as the
         quiet skirmishes. Two shimmer groups per side, drifting slowly
         out of phase, so the swarms glint rather than sit flat. */
      const limit = st.fighters.length * bm;
      for (let side = 0; side < 2; side++) {
        for (let group = 0; group < 2; group++) {
          ctx.beginPath();
          for (let i = 0; i < limit; i++) {
            const f = st.fighters[i];
            if (f.side !== side || ((i >> 1) & 1) !== group || f.dead > 0) continue;
            ctx.rect(f.x, f.y, 1.5, 1.5);
          }
          const shimmer = 0.8 + 0.2 * Math.sin(t * 0.0011 + group * 2.1 + side * 0.7);
          ctx.fillStyle = side
            ? `rgba(238,196,140,${0.62 * shimmer * bm})`
            : `rgba(184,214,246,${0.62 * shimmer * bm})`;
          ctx.fill();
        }
      }

      /* bolts crawling across the gap between two ships */
      for (const tr of st.tracers) {
        const e = (t - tr.born) / tr.life;
        if (e < 0 || e > 1) continue;
        const fx = tr.from.x, fy = tr.from.y, gx = tr.to.x, gy = tr.to.y;
        const dx = gx - fx, dy = gy - fy, m = Math.hypot(dx, dy) || 1;
        const hx = fx + dx * e, hy = fy + dy * e;
        const len = Math.min(12, m * 0.25);
        ctx.strokeStyle = tr.side
          ? `rgba(255,186,120,${0.6 * Math.sin(Math.PI * e) * bm})`
          : `rgba(150,205,255,${0.6 * Math.sin(Math.PI * e) * bm})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx - (dx / m) * len, hy - (dy / m) * len);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }

      /* flashes: small and quick-ish for fighters, a slow bloom and a
         spreading ring when a capital ship goes */
      if (boomSprite) {
        ctx.globalCompositeOperation = "lighter";
        for (const b of st.booms) {
          const age = t - b.born;
          if (age < 0) continue;
          const e = age / b.life;
          if (e >= 1) continue;
          const sz = b.size * (0.45 + 1.45 * Math.pow(e, 0.35));
          ctx.globalAlpha = Math.min(b.cap || 0.6, Math.pow(1 - e, 1.8) * 0.95) * bm;
          ctx.drawImage(boomSprite, b.x - sz, b.y - sz, sz * 2, sz * 2);
          if (b.ring) {
            ctx.globalAlpha = 1;
            ctx.strokeStyle = `rgba(255,214,168,${(1 - e) * 0.32 * bm})`;
            ctx.lineWidth = 1.4 * (1 - e) + 0.4;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.size * (0.6 + 2.6 * e), 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }

      for (const sp of st.sparks) {
        const e = (t - sp.born) / sp.life;
        if (e < 0 || e >= 1) continue;
        ctx.fillStyle = `rgba(255,${(214 - 50 * e) | 0},${(160 - 80 * e) | 0},${(1 - e) * 0.7 * bm})`;
        ctx.fillRect(sp.x, sp.y, 1.4, 1.4);
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function build() {
      const rect = cv.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      DPR = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      R = Math.hypot(W, H) / 2;

      const count = clamp(Math.round((W * H) / 3200), 160, 460);
      if (battleSim) battleSim = makeBattle(W, H);
      boomSprite = boomSprite || makeBoomSprite();
      halos = halos || [makeHalo("150,205,255"), makeHalo("255,176,104")];
      stars = [];
      for (let i = 0; i < count; i++) {
        const inArm = Math.random() < 0.6;
        let r, th;
        if (inArm) {
          const arm = Math.floor(Math.random() * 2);
          r = Math.pow(Math.random(), 0.55) * R * 1.15;
          th = (r / R) * 2.5 + arm * Math.PI + rnd(-0.3, 0.3);
        } else {
          r = Math.pow(Math.random(), 0.62) * R * 1.4;
          th = rnd(0, Math.PI * 2);
        }
        const core = 1 - clamp(r / (R * 1.3), 0, 1);
        stars.push({
          r, th,
          size: rnd(0.5, 1.2) + (Math.random() < 0.05 ? 0.5 : 0),
          base: rnd(0.16, 0.55) + core * 0.35,
          tw: rnd(0, Math.PI * 2),
          tws: rnd(0.4, 1.4),
          warm: Math.random() < 0.28,
          ember: Math.random() < 0.07,
        });
      }
      fights = [];
      waves = [];

      /* A beat after first paint, so the page is never held up by it. */
      clearTimeout(skyTimer);
      skyTimer = setTimeout(() => {
        const far = deep.current;
        if (!far || !far.style) return;
        paintDeepSky(far);
        far.style.opacity = 1;
      }, 60);
    }

    /* ---------- fleet engagements ---------- */
    function spawnFight(now) {
      /* out in the disc, clear of the panels that sit mid-screen */
      const r = R * rnd(0.46, 0.98);
      const th = rnd(0, Math.PI * 2);
      const face = rnd(0, Math.PI * 2);
      const reach = rnd(24, 44);
      const ships = [];
      for (let side = 0; side < 2; side++) {
        const dir = side ? -1 : 1;
        const n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          ships.push({
            side,
            x: Math.cos(face) * reach * -dir + rnd(-9, 9),
            y: Math.sin(face) * reach * -dir + rnd(-9, 9),
            vx: Math.cos(face) * dir * rnd(0.10, 0.24),
            vy: Math.sin(face) * dir * rnd(0.10, 0.24),
            alive: true,
          });
        }
      }
      fights.push({
        r, th, born: now, life: rnd(5400, 8600),
        ships, tracers: [], flashes: [],
        nextShot: now + rnd(400, 1000),
      });
    }

    function stepFights(now, dt) {
      const maxFights = 1 + Math.floor(heat * 2);
      if (heat > 0.06 && fights.length < maxFights && now > nextFight) {
        spawnFight(now);
        nextFight = now + (16000 - 10000 * heat) * rnd(0.7, 1.3);
      }
      for (let i = fights.length - 1; i >= 0; i--) {
        const f = fights[i];
        const age = now - f.born;
        if (age > f.life) { fights.splice(i, 1); continue; }
        f.ships.forEach((s) => { s.x += s.vx * dt * 0.06; s.y += s.vy * dt * 0.06; });

        if (now > f.nextShot && age > 700 && age < f.life - 900) {
          const a = f.ships.filter((s) => s.alive && s.side === 0);
          const b = f.ships.filter((s) => s.alive && s.side === 1);
          if (a.length && b.length) {
            const from = pick(Math.random() < 0.5 ? a : b);
            const to = pick(from.side === 0 ? b : a);
            f.tracers.push({ from, to, born: now, life: rnd(180, 300) });
            if (Math.random() < 0.22) {
              to.alive = false;
              f.flashes.push({ x: to.x, y: to.y, born: now, life: rnd(420, 700), size: rnd(4, 9) });
            }
          }
          f.nextShot = now + rnd(180, 620);
        }
        f.tracers = f.tracers.filter((t) => now - t.born < t.life);
        f.flashes = f.flashes.filter((t) => now - t.born < t.life);
      }
    }

    function drawFights(now, cx, cy) {
      const strength = 0.34 + 0.5 * heat;
      for (const f of fights) {
        const age = now - f.born;
        const fade = Math.min(1, age / 900) * Math.min(1, (f.life - age) / 1300);
        if (fade <= 0.01) continue;
        const th = f.th + spin * (1.9 / (0.55 + f.r / R));
        const ox = cx + Math.cos(th) * f.r;
        const oy = cy + Math.sin(th) * f.r * 0.62;
        if (ox < -80 || ox > W + 80 || oy < -80 || oy > H + 80) continue;
        const k = fade * strength;

        for (const t of f.tracers) {
          const e = (now - t.born) / t.life;
          const a = (1 - e) * k * 0.85;
          ctx.strokeStyle = t.from.side === 0 ? `rgba(150,205,255,${a})` : `rgba(255,186,120,${a})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ox + t.from.x, oy + t.from.y);
          const px = t.from.x + (t.to.x - t.from.x) * Math.min(1, e * 1.7);
          const py = t.from.y + (t.to.y - t.from.y) * Math.min(1, e * 1.7);
          ctx.lineTo(ox + px, oy + py);
          ctx.stroke();
        }

        for (const s of f.ships) {
          if (!s.alive) continue;
          ctx.fillStyle = s.side === 0 ? `rgba(184,214,246,${k * 0.8})` : `rgba(238,196,140,${k * 0.8})`;
          ctx.fillRect(ox + s.x, oy + s.y, 1.6, 1.6);
        }

        for (const fl of f.flashes) {
          const e = (now - fl.born) / fl.life;
          const rr = fl.size * (0.4 + e * 1.6);
          const a = Math.min(0.7, Math.pow(1 - e, 2) * k * 1.4);
          const g = ctx.createRadialGradient(ox + fl.x, oy + fl.y, 0, ox + fl.x, oy + fl.y, rr);
          g.addColorStop(0, `rgba(255,236,196,${a})`);
          g.addColorStop(0.4, `rgba(255,168,92,${a * 0.5})`);
          g.addColorStop(1, "rgba(255,140,60,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox + fl.x, oy + fl.y, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    /* ---------- a scored point ripples out from the core ---------- */
    function drawWaves(now, cx, cy) {
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        const e = (now - w.born) / 2000;
        if (e >= 1) { waves.splice(i, 1); continue; }
        const rr = R * (0.06 + 1.0 * Math.pow(e, 0.62));
        const a = Math.pow(1 - e, 2.2) * 0.34;
        ctx.strokeStyle = `rgba(${w.rgb[0]},${w.rgb[1]},${w.rgb[2]},${a})`;
        ctx.lineWidth = 1 + 5 * (1 - e);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rr, rr * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function draw(now, dt) {
      const cx = W / 2;
      const cy = H * 0.46;
      const heatBase = heat * heat * (3 - 2 * heat);
      /* battle mode drives the nebula to full burn regardless of round */
      const heatEased = Math.max(heatBase, bmix * 0.85);
      ctx.clearRect(0, 0, W, H);

      /* A jump: every star runs outward one full lap of the disc and ends
         exactly where it began, so nothing is out of place afterwards. */
      const we = warpAt ? (now - warpAt) / WARP_MS : 1;
      const warping = we < 1;
      const lap = warping ? we * we * we * (we * (we * 6 - 15) + 10) : 0;
      const rush = warping ? Math.pow(Math.sin(Math.PI * we), 2) : 0;

      const gain = 1 + 0.3 * heatEased;
      const twAmp = 0.22 + 0.16 * heatEased;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const th = s.th + spin * (1.9 / (0.55 + s.r / R));
        let sr = s.r;
        if (warping) {
          const u = s.r / (R * 1.4) + lap;
          sr = (u - Math.floor(u)) * R * 1.4;
        }
        const x = cx + Math.cos(th) * sr;
        const y = cy + Math.sin(th) * sr * 0.62;
        if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
        const flicker = animate ? 1 - twAmp + twAmp * (0.5 + 0.5 * Math.sin(now * 0.0009 * s.tws + s.tw)) : 1;
        let a = clamp(s.base * gain * flicker, 0, 1);
        let col;
        if (s.ember && heatEased > 0.12) {
          const e = heatEased * (0.72 + 0.28 * Math.sin(now * 0.0006 * s.tws + s.tw * 2));
          a = clamp(a + 0.3 * e, 0, 1);
          col = `rgba(${Math.round(233 + 12 * e)},${Math.round(170 - 44 * e)},${Math.round(120 - 62 * e)},${a})`;
        } else if (s.warm) {
          col = `rgba(233,${Math.round(209 - 22 * heatEased)},${Math.round(145 - 40 * heatEased)},${a})`;
        } else {
          col = `rgba(${Math.round(214 + 14 * heatEased)},${Math.round(226 - 14 * heatEased)},${Math.round(246 - 34 * heatEased)},${a})`;
        }
        const sz = s.size + (s.ember ? heatEased * 0.4 : 0);
        /* a short trail while it travels, growing out of the star itself and
           shrinking back into it, so there is no moment where it switches */
        const trail = rush * (3 + sr * 0.05);
        if (trail > 1) {
          const tail = Math.max(0, sr - trail);
          ctx.globalAlpha = 1 - rush * (1 - Math.min(1, sr / (R * 0.16)));
          ctx.strokeStyle = col;
          ctx.lineCap = "round";
          ctx.lineWidth = Math.max(0.8, sz * 0.9);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(th) * tail, cy + Math.sin(th) * tail * 0.62);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          continue;
        }
        ctx.fillStyle = col;
        if (sz > 1.2) {
          ctx.beginPath();
          ctx.arc(x, y, sz * 0.62, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, sz, sz);
        }
      }

      /* muzzle flashes and shockwaves glow, so they add rather than cover */
      ctx.globalCompositeOperation = "lighter";
      drawFights(now, cx, cy);
      if (battleSim && bmix > 0.01) drawBattle(bmix);
      drawWaves(now, cx, cy);
      ctx.globalCompositeOperation = "source-over";
    }

    function frame(now) {
      /* behind a modal's veil a third of the frames is plenty, and it leaves
         the GPU to the blur */
      if (Stage.veils > 0 && (skip = (skip + 1) % 3)) { raf = requestAnimationFrame(frame); return; }
      if (Stage.warp !== warpSeen) {
        /* asked again while still travelling: carry on, never start over */
        warpSeen = Stage.warp;
        if (!warpAt || now - warpAt >= WARP_MS) warpAt = now;
      }
      const raw = last ? Math.min(64, now - last) : 16;
      last = now;

      /* a paused game glides to a near halt rather than snapping */
      const wanted = live.current.slow ? 0.05 : 1;
      rate += (wanted - rate) * (1 - Math.pow(0.5, raw / 420));
      const dt = raw * rate;

      heat += (live.current.heat - heat) * (1 - Math.pow(0.5, raw / 900));
      spin += dt * 0.0000055 * (1 + 0.6 * heat);

      const p = live.current.pulse;
      if (p && p.id !== seenPulse) {
        seenPulse = p.id;
        waves.push({ born: now, rgb: hexToRgb(p.color || "#c9a24b") });
      }

      /* battle mode: ease the mix, create the sim on demand, free it once
         faded out, so leaving it off costs nothing at all */
      const wantBattle = live.current.battle ? 1 : 0;
      bmix += (wantBattle - bmix) * (1 - Math.pow(0.5, raw / 1300));
      if (wantBattle && !battleSim) battleSim = makeBattle(W, H);
      if (!wantBattle && bmix < 0.005) { bmix = 0; battleSim = null; }
      if (battleSim) battleSim.step(dt, bmix);

      stepFights(now, dt);
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }

    build();
    if (animate) raf = requestAnimationFrame(frame);
    else {
      heat = live.current.heat;
      if (live.current.battle) { battleSim = makeBattle(W, H); battleSim.step(900, 1); bmix = 1; }
      draw(0, 16);
    }

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { build(); if (!animate) draw(0, 16); }, 180);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      clearTimeout(skyTimer);
      window.removeEventListener("resize", onResize);
    };
  }, [moving, stillKey]);

  return (
    <>
      <canvas ref={deep} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, display: "block", opacity: 0, transition: "opacity 1600ms ease" }} />
      <canvas ref={ref} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, display: "block" }} />
      <div
        style={{
          position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
          background:
            "radial-gradient(110% 110% at 50% 42%, transparent 40%, rgba(2,3,7,0.6))",
        }}
      />
    </>
  );
}

/* How hot the sky runs, given the round. Round 1 is cold and distant;
   the war is fully lit by round 5, which is where a game usually turns,
   and rounds 6+ hold at that ceiling rather than escalating further.
   The curve is eased so rounds 2 and 3 already look different. */
const roundHeat = (round) => {
  const t = clamp(((round || 1) - 1) / 4, 0, 1);
  return t * (2 - t); // ease-out: early rounds gain faster
};
/* ============================================================
   REDUCER
   Rules of the house:
   1. Nothing mutates game state except this function.
   2. Clocks are stored as accumulated ms plus a start stamp.
      Live ticking is derived at render time and never written,
      so the undo stack stays clean.
   ============================================================ */

const initialState = () => ({
  stage: "setup",
  gameId: null,
  round: 1,
  phase: "strategy",
  options: {
    vpLimit: 10,
    turnTimers: true,
    apAlertSeconds: 180,
    galaxy: true,
  },
  players: [],
  speakerId: null,
  zeroTokenId: null,
  cards: freshCards(),
  strategyDone: false,
  activeIndex: 0,
  turnStartedAt: null,
  gameStartedAt: null,
  endedAt: null,
  pausedAccumMs: 0,
  pausedAt: null,
  statusSteps: STATUS_STEPS.map(() => false),
  custodiansTaken: false,
  agenda: null,
  vpHistory: [],
  log: [],
});

function pushLog(state, text) {
  return [{ id: uid(), round: state.round, phase: state.phase, text }, ...state.log].slice(0, 220);
}

function accrueTurn(state, now) {
  if (!state.options.turnTimers || state.turnStartedAt == null) return state.players;
  const order = initiativeOrder(state);
  const active = order[state.activeIndex];
  if (!active) return state.players;
  const delta = Math.max(0, now - state.turnStartedAt);
  return state.players.map((p) =>
    p.id === active.id
      ? { ...p, totalMs: p.totalMs + delta, roundMs: p.roundMs + delta, turns: p.turns + 1 }
      : p
  );
}

function advanceSeat(state, players, now) {
  const order = initiativeOrder({ ...state, players });
  const n = order.length;
  const live = order.filter((p) => players.find((q) => q.id === p.id).passed === false);
  if (live.length === 0) return { ...state, players, turnStartedAt: null };
  let idx = state.activeIndex;
  for (let step = 1; step <= n; step++) {
    const cand = (state.activeIndex + step) % n;
    if (!players.find((q) => q.id === order[cand].id).passed) {
      idx = cand;
      break;
    }
  }
  return { ...state, players, activeIndex: idx, turnStartedAt: now };
}

function reducer(state, action) {
  const now = action.now || Date.now();

  switch (action.type) {
    /* ---------- setup ---------- */
    case "START_GAME": {
      const { players, speakerId, options } = action;
      const s = {
        ...initialState(),
        options: { ...initialState().options, ...options },
        stage: "playing",
        gameId: uid(),
        phase: "strategy",
        players: players.map((p, i) => ({
          id: p.id,
          seat: i,
          name: p.name || factionOf(p.factionId)?.short || `Seat ${i + 1}`,
          factionId: p.factionId,
          colorId: p.colorId,
          vp: 0,
          passed: false,
          totalMs: 0,
          roundMs: 0,
          turns: 0,
          speakerRounds: 0,
          tg: 0,
          acts: { strategic: 0, tactical: 0, component: 0, pass: 0 },
        })),
        speakerId,
        gameStartedAt: now,
      };
      const naalu = s.players.find((p) => p.factionId === "naalu");
      s.zeroTokenId = naalu ? naalu.id : null;
      s.players = s.players.map((p) => (p.id === speakerId ? { ...p, speakerRounds: 1 } : p));
      s.log = pushLog(s, `Game begins. ${s.players.length} players.`);
      return s;
    }

    /* ---------- strategy phase ---------- */
    case "PICK_CARD": {
      const { playerId, n } = action;
      const card = state.cards[n];
      if (card.ownerId) return state;
      const gained = card.tg;
      const cards = { ...state.cards, [n]: { ...card, ownerId: playerId, tg: 0 } };
      const players = state.players.map((p) => (p.id === playerId ? { ...p, tg: p.tg + gained } : p));
      const who = players.find((p) => p.id === playerId);
      const total = state.players.length * picksPerPlayer(state.players.length);
      const taken = Object.values(cards).filter((c) => c.ownerId).length;
      return {
        ...state,
        cards,
        players,
        strategyDone: taken >= total,
        log: pushLog(state, `${who.name} takes ${STRATEGIES[n - 1].name}${gained ? ` (+${gained} TG)` : ""}`),
      };
    }

    case "UNPICK_CARD": {
      const { n } = action;
      const card = state.cards[n];
      if (!card.ownerId) return state;
      const who = state.players.find((p) => p.id === card.ownerId);
      return {
        ...state,
        cards: { ...state.cards, [n]: { ...card, ownerId: null } },
        strategyDone: false,
        log: pushLog(state, `${who?.name} returns ${STRATEGIES[n - 1].name}`),
      };
    }

    case "SWAP_CARDS": {
      const { a, b } = action;
      const ca = state.cards[a];
      const cb = state.cards[b];
      const na = state.players.find((p) => p.id === ca.ownerId);
      const nb = state.players.find((p) => p.id === cb.ownerId);
      return {
        ...state,
        cards: { ...state.cards, [a]: { ...ca, ownerId: cb.ownerId }, [b]: { ...cb, ownerId: ca.ownerId } },
        log: pushLog(state, `Swap: ${na?.name || "open"} and ${nb?.name || "open"} exchange ${STRATEGIES[a - 1].name} and ${STRATEGIES[b - 1].name}`),
      };
    }

    case "SET_ZERO_TOKEN": {
      const who = state.players.find((p) => p.id === action.playerId);
      return {
        ...state,
        zeroTokenId: action.playerId,
        log: pushLog(state, action.playerId ? `Initiative 0 token to ${who?.name}` : "Initiative 0 token removed"),
      };
    }

    case "BEGIN_ACTION_PHASE": {
      const order = initiativeOrder(state);
      return {
        ...state,
        phase: "action",
        activeIndex: 0,
        turnStartedAt: now,
        log: pushLog({ ...state, phase: "action" }, `Action phase. ${order[0]?.name} has initiative.`),
      };
    }

    /* ---------- action phase ---------- */
    case "TAKE_ACTION": {
      const kind = action.kind;
      const order = initiativeOrder(state);
      const active = order[state.activeIndex];
      if (!active) return state;
      let players = accrueTurn(state, now);
      players = players.map((p) =>
        p.id === active.id ? { ...p, acts: { ...p.acts, [kind]: p.acts[kind] + 1 } } : p
      );
      let cards = state.cards;
      if (kind === "strategic" && action.cardN) {
        cards = { ...cards, [action.cardN]: { ...cards[action.cardN], used: true } };
      }
      const label =
        kind === "strategic"
          ? `${active.name} plays ${action.cardN ? STRATEGIES[action.cardN - 1].name : "a strategy card"}`
          : `${active.name} takes an action`;
      const next = advanceSeat({ ...state, cards }, players, now);
      return { ...next, log: pushLog(state, label) };
    }

    case "PASS": {
      const order = initiativeOrder(state);
      const active = order[state.activeIndex];
      if (!active) return state;
      /* A player may not pass until they have played every strategy
         card they hold. Enforced here so it cannot be routed around. */
      const held = Object.values(state.cards).filter((c) => c.ownerId === active.id);
      if (held.some((c) => !c.used)) return state;
      let players = accrueTurn(state, now);
      players = players.map((p) =>
        p.id === active.id ? { ...p, passed: true, acts: { ...p.acts, pass: p.acts.pass + 1 } } : p
      );
      const next = advanceSeat(state, players, now);
      return { ...next, log: pushLog(state, `${active.name} passes`) };
    }

    case "SKIP_TURN": {
      const order = initiativeOrder(state);
      const active = order[state.activeIndex];
      const players = accrueTurn(state, now);
      const next = advanceSeat(state, players, now);
      return { ...next, log: pushLog(state, `Turn skipped past ${active?.name}`) };
    }

    case "BEGIN_STATUS_PHASE": {
      const players = accrueTurn(state, now);
      return {
        ...state,
        players,
        phase: "status",
        turnStartedAt: null,
        statusSteps: STATUS_STEPS.map(() => false),
        log: pushLog({ ...state, phase: "status" }, "Status phase"),
      };
    }

    /* ---------- scoring, at any moment ---------- */
    case "ADJUST_VP": {
      const players = state.players.map((p) =>
        p.id === action.playerId ? { ...p, vp: clamp(p.vp + action.delta, 0, state.options.vpLimit) } : p
      );
      const who = players.find((p) => p.id === action.playerId);
      const before = state.players.find((p) => p.id === action.playerId).vp;
      if (who.vp === before) return state;
      return {
        ...state,
        players,
        log: pushLog(state, `${who.name} ${action.delta > 0 ? "scores" : "loses"} ${Math.abs(action.delta)} VP, now ${who.vp}`),
      };
    }

    case "ADJUST_TG": {
      const players = state.players.map((p) =>
        p.id === action.playerId ? { ...p, tg: Math.max(0, p.tg + action.delta) } : p
      );
      return { ...state, players };
    }

    case "TOGGLE_STATUS_STEP":
      return { ...state, statusSteps: state.statusSteps.map((v, i) => (i === action.index ? !v : v)) };

    case "SET_CUSTODIANS":
      return {
        ...state,
        custodiansTaken: action.value,
        log: pushLog(state, action.value ? "Custodians token removed from Mecatol Rex" : "Custodians token returned"),
      };

    case "SET_SPEAKER": {
      if (state.speakerId === action.playerId) return state;
      const who = state.players.find((p) => p.id === action.playerId);
      const players = state.players.map((p) =>
        p.id === action.playerId ? { ...p, speakerRounds: p.speakerRounds + 1 } : p
      );
      return { ...state, players, speakerId: action.playerId, log: pushLog(state, `${who?.name} becomes Speaker`) };
    }

    /* ---------- agenda phase: a checklist and influence counters ---------- */
    case "BEGIN_AGENDA_PHASE":
      return {
        ...state,
        phase: "agenda",
        agenda: {
          steps: Array.from({ length: AGENDA_STEP_COUNT }, () => false),
          influence: Object.fromEntries(state.players.map((p) => [p.id, 0])),
        },
        log: pushLog({ ...state, phase: "agenda" }, "Agenda phase"),
      };

    case "TOGGLE_AGENDA_STEP":
      if (!state.agenda) return state;
      return {
        ...state,
        agenda: { ...state.agenda, steps: state.agenda.steps.map((v, i) => (i === action.index ? !v : v)) },
      };

    case "ADJUST_INFLUENCE": {
      if (!state.agenda) return state;
      const cur = state.agenda.influence[action.playerId] || 0;
      const next = clamp(cur + action.delta, 0, 99);
      if (next === cur) return state;
      return { ...state, agenda: { ...state.agenda, influence: { ...state.agenda.influence, [action.playerId]: next } } };
    }

    case "RESET_INFLUENCE": {
      if (!state.agenda) return state;
      return {
        ...state,
        agenda: { ...state.agenda, influence: Object.fromEntries(state.players.map((p) => [p.id, 0])) },
        log: pushLog(state, "Influence counters cleared"),
      };
    }

    /* ---------- round turnover ---------- */
    case "NEXT_ROUND": {
      const snapshot = { round: state.round, vps: Object.fromEntries(state.players.map((p) => [p.id, p.vp])) };
      const players = state.players.map((p) => ({ ...p, passed: false }));
      const naalu = players.find((p) => p.factionId === "naalu");
      const cards = freshCards();
      Object.keys(state.cards).forEach((n) => {
        if (!state.cards[n].ownerId) cards[n].tg = state.cards[n].tg + 1;
      });
      return {
        ...state,
        round: state.round + 1,
        phase: "strategy",
        players,
        cards,
        strategyDone: false,
        activeIndex: 0,
        turnStartedAt: null,
        agenda: null,
        zeroTokenId: naalu ? naalu.id : null,
        statusSteps: STATUS_STEPS.map(() => false),
        vpHistory: [...state.vpHistory, snapshot],
        log: pushLog({ ...state, round: state.round + 1, phase: "strategy" }, `Round ${state.round + 1} begins`),
      };
    }

    /* ---------- clock ---------- */
    case "PAUSE":
      if (state.pausedAt) return state;
      return { ...state, pausedAt: now, log: pushLog(state, "Game paused") };

    case "RESUME": {
      if (!state.pausedAt) return state;
      const gap = now - state.pausedAt;
      return {
        ...state,
        pausedAt: null,
        pausedAccumMs: state.pausedAccumMs + gap,
        turnStartedAt: state.turnStartedAt ? state.turnStartedAt + gap : null,
        log: pushLog(state, "Game resumed"),
      };
    }

    case "SET_OPTION":
      return { ...state, options: { ...state.options, [action.key]: action.value } };

    case "SET_PLAYER_FIELD":
      return {
        ...state,
        players: state.players.map((p) => (p.id === action.playerId ? { ...p, [action.key]: action.value } : p)),
      };

    case "END_GAME": {
      const snapshot = { round: state.round, vps: Object.fromEntries(state.players.map((p) => [p.id, p.vp])) };
      const players = accrueTurn(state, now);
      return {
        ...state,
        players,
        stage: "ended",
        turnStartedAt: null,
        endedAt: now,
        vpHistory: [...state.vpHistory, snapshot],
        log: pushLog(state, "Game over"),
      };
    }

    case "RESTORE":
      return action.state;

    case "RESET":
      return initialState();

    default:
      return state;
  }
}

/* Most points first. A tie goes to whoever is earlier in initiative order,
   which is how the rules settle who got there first. */
function standings(state) {
  const seat = initiativeOrder(state).map((p) => p.id);
  return [...state.players].sort((a, b) => b.vp - a.vp || seat.indexOf(a.id) - seat.indexOf(b.id));
}

/* Build the permanent record written to the archive when a game ends. */
function toArchiveRecord(state, durationMs, completed = true) {
  const winner = standings(state)[0];
  /* An abandoned game still counts toward time at the table, but nobody won
     it, so no faction or commander is credited with the victory. */
  return {
    id: state.gameId || uid(),
    finishedAt: state.endedAt || Date.now(),
    durationMs,
    rounds: state.round,
    vpLimit: state.options.vpLimit,
    completed,
    winnerFactionId: completed && winner ? winner.factionId : null,
    winnerName: completed && winner ? winner.name : null,
    players: state.players.map((p) => ({
      name: p.name,
      factionId: p.factionId,
      colorId: p.colorId,
      vp: p.vp,
      totalMs: p.totalMs,
      turns: p.turns,
      speakerRounds: p.speakerRounds,
      acts: p.acts,
    })),
  };
}
/* Elapsed play time for a game state, pauses removed. */
function elapsedOf(st) {
  if (!st || !st.gameStartedAt) return 0;
  return Math.max(0, (st.endedAt || Date.now()) - st.gameStartedAt - (st.pausedAccumMs || 0));
}

/* A game only earns an archive entry once something actually happened, so
   a mis-tapped setup does not litter the record. */
function worthArchiving(st) {
  if (!st || st.stage !== "playing" || !st.gameId || !st.players.length) return false;
  if (st.round > 1) return true;
  if (st.players.some((p) => p.vp > 0 || p.turns > 0)) return true;
  return elapsedOf(st) > 90 * 1000;
}

/* ============================================================
   HISTORY — the whole reason this app exists
   ============================================================ */
const HISTORY_DEPTH = 80;

function describeDiff(before, after) {
  const a = after.log && after.log[0];
  const b = before.log && before.log[0];
  if (a && (!b || a.id !== b.id)) return a.text;
  if (before.phase !== after.phase) return `${after.phase} phase`;
  return "last change";
}

function useGame() {
  const [hist, setHist] = useState(() => ({ past: [], present: initialState(), future: [] }));
  const ref = useRef(hist);
  ref.current = hist;

  const dispatch = useCallback((action) => {
    setHist((h) => {
      const next = reducer(h.present, { ...action, now: action.now || Date.now() });
      if (next === h.present) return h;
      if (action.type === "RESTORE" || action.type === "RESET") return { past: [], present: next, future: [] };
      if (action.undoable === false) return { ...h, present: next };
      return { past: [...h.past, h.present].slice(-HISTORY_DEPTH), present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    const h = ref.current;
    if (!h.past.length) return null;
    const prev = h.past[h.past.length - 1];
    const label = describeDiff(prev, h.present);
    const next = { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future].slice(0, HISTORY_DEPTH) };
    ref.current = next;
    setHist(next);
    return label;
  }, []);

  const redo = useCallback(() => {
    const h = ref.current;
    if (!h.future.length) return null;
    const nxt = h.future[0];
    const label = describeDiff(h.present, nxt);
    const next = { past: [...h.past, h.present].slice(-HISTORY_DEPTH), present: nxt, future: h.future.slice(1) };
    ref.current = next;
    setHist(next);
    return label;
  }, []);

  const restore = useCallback((snap) => {
    const next = { past: snap.past || [], present: snap.present, future: [] };
    ref.current = next;
    setHist(next);
  }, []);

  return {
    state: hist.present,
    dispatch,
    undo,
    redo,
    restore,
    canUndo: hist.past.length > 0,
    canRedo: hist.future.length > 0,
    depth: hist.past.length,
    snapshot: { past: hist.past.slice(-25), present: hist.present },
  };
}

/* ============================================================
   STORAGE — live session plus a permanent archive
   ============================================================ */
const SAVE_KEY = "ti4:session:v2";
const ARCHIVE_KEY = "ti4:archive:v2";

async function saveSession(snapshot) {
  try {
    if (!window.storage) return;
    await window.storage.set(SAVE_KEY, JSON.stringify({ v: 2, at: Date.now(), ...snapshot }));
  } catch (e) { /* storage is a nicety, never a blocker */ }
}

async function loadSession() {
  try {
    if (!window.storage) return null;
    const res = await window.storage.get(SAVE_KEY);
    if (!res || !res.value) return null;
    const parsed = JSON.parse(res.value);
    return parsed && parsed.present ? parsed : null;
  } catch (e) { return null; }
}

async function clearSession() {
  try { if (window.storage) await window.storage.delete(SAVE_KEY); } catch (e) {}
}

async function loadArchive() {
  try {
    if (!window.storage) return [];
    const res = await window.storage.get(ARCHIVE_KEY);
    if (!res || !res.value) return [];
    const parsed = JSON.parse(res.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) { return []; }
}

async function appendArchive(record) {
  try {
    if (!window.storage) return [record];
    const list = await loadArchive();
    if (list.some((g) => g.id === record.id)) return list;
    const next = [record, ...list].slice(0, 250);
    await window.storage.set(ARCHIVE_KEY, JSON.stringify(next));
    return next;
  } catch (e) { return [record]; }
}

async function clearArchive() {
  try { if (window.storage) await window.storage.delete(ARCHIVE_KEY); } catch (e) {}
}

/* Roll the archive up per faction. Total time at the table is the
   headline number here, so it drives the default sort. */
function factionTotals(archive) {
  const map = {};
  archive.forEach((g) => {
    g.players.forEach((p) => {
      if (!map[p.factionId]) map[p.factionId] = { factionId: p.factionId, games: 0, wins: 0, totalMs: 0, turns: 0, vp: 0 };
      const e = map[p.factionId];
      e.games += 1;
      e.totalMs += p.totalMs || 0;
      e.turns += p.turns || 0;
      e.vp += p.vp || 0;
      if (g.winnerFactionId === p.factionId) e.wins += 1;
    });
  });
  return Object.values(map).sort((a, b) => b.totalMs - a.totalMs);
}

/* The same people play again and again, so roll the archive up by
   name as well as by faction. This is the one that settles arguments. */
function commanderTotals(archive) {
  const map = {};
  archive.forEach((g) => {
    g.players.forEach((p) => {
      const key = (p.name || "").trim() || "Unnamed";
      if (!map[key]) map[key] = { name: key, games: 0, wins: 0, totalMs: 0, turns: 0, vp: 0 };
      const e = map[key];
      e.games += 1;
      e.totalMs += p.totalMs || 0;
      e.turns += p.turns || 0;
      e.vp += p.vp || 0;
      if (g.winnerName === p.name && g.winnerFactionId === p.factionId) e.wins += 1;
    });
  });
  return Object.values(map).sort((a, b) => b.totalMs - a.totalMs);
}

/* ============================================================
   GLOBAL STYLE
   ============================================================ */
function GlobalStyle() {
  return (
    <style>{`
*, *::before, *::after { box-sizing: border-box; }
.ti4-root {
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
  overscroll-behavior: none;
  touch-action: manipulation;
  /* Added to the home screen the page draws edge to edge, under the iPad's
     status bar and home indicator. Inset the whole shell so nothing of the
     UI ever sits beneath them. The insets are zero in a browser tab. */
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}
/* A little breathing room under the status bar even where iOS reports no
   inset, so the round and phase never sit flush against the clock. */
@media (display-mode: standalone) {
  .ti4-root { padding-top: calc(env(safe-area-inset-top, 0px) + 6px); }
}
.ti4-root button { font: inherit; color: inherit; background: none; border: none; cursor: pointer; }
.ti4-root input { font: inherit; color: inherit; }
.ti4-root button, .ti4-root .nosel { user-select: none; -webkit-user-select: none; }
.ti4-root :focus-visible { outline: 2px solid ${T.energy}; outline-offset: 2px; border-radius: 4px; }

.ti4-scroll::-webkit-scrollbar { width: 9px; height: 9px; }
.ti4-scroll::-webkit-scrollbar-track { background: transparent; }
.ti4-scroll::-webkit-scrollbar-thumb { background: rgba(201,162,75,0.24); border-radius: 99px; }

/* ---------- motion ----------
   One vocabulary for the whole console. Entrances ease out hard and land
   softly; anything you touch answers with a little spring. Every effect is
   transform or opacity, so the GPU carries it and the galaxy keeps its
   frame rate. */
:root {
  --e-out: cubic-bezier(.16, 1, .3, 1);
  --e-spring: cubic-bezier(.34, 1.56, .64, 1);
  --e-soft: cubic-bezier(.22, 1.2, .36, 1);
  --e-inout: cubic-bezier(.65, 0, .35, 1);
}

/* Press: every enabled button sinks under the finger and springs back. Set
   by a delegated pointer handler (iOS only honours :active with a touch
   listener), and on the individual scale property so it composes with any
   inline transform a button already has. */
/* !important so it wins over the odd inline transition, which would
   otherwise drop scale from the list and make the press snap. */
.ti4-root button {
  scale: 1;
  transition: scale 460ms var(--e-spring), transform 320ms var(--e-out), background-color 240ms, border-color 240ms,
    color 240ms, box-shadow 280ms, opacity 240ms, filter 220ms !important;
}
.ti4-root button.ti4-down:not(:disabled) {
  scale: var(--press, .96); filter: brightness(1.14);
  transition: scale 90ms ease-out, transform 320ms var(--e-out), background-color 240ms, border-color 240ms,
    color 240ms, box-shadow 280ms, opacity 240ms, filter 90ms !important;
}
@media (hover: hover) {
  .ti4-root button:not(:disabled):hover { filter: brightness(1.08); }
}

/* Ripple: light spreading from the exact point of contact. */
.ti4-ripple-host { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; z-index: 3; }
.ti4-ripple {
  position: absolute; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(255,250,235,var(--glow, .42)) 0%, rgba(255,250,235,calc(var(--glow, .42) / 3)) 45%, rgba(255,250,235,0) 70%);
  transform: translate(-50%, -50%) scale(0); mix-blend-mode: screen;
  animation: ti4-ripple 640ms var(--e-out) forwards;
}
@keyframes ti4-ripple { 60% { opacity: 1; } to { transform: translate(-50%, -50%) scale(1); opacity: 0; } }

/* A slow band of light across gold, the way polished metal catches a lamp. */
.ti4-sheen { position: relative; overflow: hidden; isolation: isolate; }
.ti4-sheen::after {
  content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none;
  background: linear-gradient(105deg, rgba(255,255,255,0) 38%, rgba(255,253,240,.55) 50%, rgba(255,255,255,0) 62%);
  background-size: 260% 100%; background-repeat: no-repeat; background-position: 160% 0;
  mix-blend-mode: soft-light; animation: ti4-sheen 6.5s var(--e-inout) 1.2s infinite;
}
@keyframes ti4-sheen { 0% { background-position: 160% 0; } 22%, 100% { background-position: -60% 0; } }
.ti4-sheen-text {
  background-image: linear-gradient(105deg, rgba(255,255,255,0) 42%, rgba(255,251,236,.95) 50%, rgba(255,255,255,0) 58%), var(--gold);
  background-size: 300% 100%, 100% 100%; background-repeat: no-repeat;
  background-position: 150% 0, 0 0;
  animation: ti4-sheen-text 7.5s var(--e-inout) 1.6s infinite;
}
@keyframes ti4-sheen-text { 0% { background-position: 150% 0, 0 0; } 26%, 100% { background-position: -50% 0, 0 0; } }

/* Entrances. --d staggers siblings. */
.ti4-in { animation: ti4-in 720ms var(--e-out) var(--d, 0ms) both; }
.ti4-in-scale { animation: ti4-in-scale 620ms var(--e-soft) var(--d, 0ms) both; }
.ti4-in-left { animation: ti4-in-left 560ms var(--e-out) var(--d, 0ms) both; }
.ti4-in-fade { animation: ti4-fade 520ms ease-out var(--d, 0ms) both; }
@keyframes ti4-in { from { opacity: 0; transform: translateY(22px) scale(.985); } to { opacity: 1; transform: none; } }
@keyframes ti4-in-scale { from { opacity: 0; transform: scale(.86); } to { opacity: 1; transform: none; } }
@keyframes ti4-in-left { from { opacity: 0; transform: translateX(-18px); } to { opacity: 1; transform: none; } }
@keyframes ti4-fade { from { opacity: 0; } to { opacity: 1; } }

/* Cards dealt onto the table, one after another. */
.ti4-deal { animation: ti4-deal 760ms var(--e-soft) var(--d, 0ms) both; transform-origin: 50% 120%; }
@keyframes ti4-deal {
  from { opacity: 0; transform: translateY(-46px) rotate(-9deg) scale(.82); }
  to { opacity: 1; transform: none; }
}

/* Numbers that change pop, so a scored point is noticed across the table. */
.ti4-num-pop { display: inline-block; animation: ti4-num-pop 560ms var(--e-spring) both; }
@keyframes ti4-num-pop { from { transform: scale(1.75); color: ${T.amberHi}; text-shadow: 0 0 18px rgba(233,209,145,.9); } to { transform: none; } }

/* A counter turning over, odometer style. The outgoing number is drawn from
   an attribute, so it is never part of the text. */
.ti4-roll { display: inline-block; clip-path: inset(-1px -12px); }
.ti4-roll > span { display: inline-block; position: relative; }
.ti4-roll > span::before { content: attr(data-prev); position: absolute; left: -12px; right: -12px; text-align: center; }
.ti4-roll-up { animation: ti4-roll-up 520ms var(--e-soft) both; }
.ti4-roll-up::before { top: -100%; }
.ti4-roll-down { animation: ti4-roll-down 520ms var(--e-soft) both; }
.ti4-roll-down::before { top: 100%; }
@keyframes ti4-roll-up { 0% { transform: translateY(100%); color: ${T.amberHi}; } 55% { color: ${T.amberHi}; } 100% { transform: none; } }
@keyframes ti4-roll-down { from { transform: translateY(-100%); } to { transform: none; } }

/* Slides along its own full-width track, so the distance is a percentage and
   the movement is still pure transform. */
.ti4-slide { transition: transform 1100ms var(--e-soft); }
.ti4-lane-fill { transform-origin: left center; transition: transform 1100ms var(--e-soft); }

/* Small controls keep their looks; the tappable area reaches past them. */
.ti4-hit { position: relative; }
.ti4-hit::before { content: ""; position: absolute; inset: -7px -3px; }

/* Undo winds back as it is pressed, redo forward. */
.ti4-turn svg { transition: transform 620ms var(--e-spring); }
.ti4-turn.ti4-down svg { transform: rotate(var(--turn, -70deg)); transition-duration: 110ms; }

/* A held card, swaying as if in the hand. */
.ti4-sway { animation: ti4-sway 9s ease-in-out infinite; }
@keyframes ti4-sway { 0%, 100% { transform: rotateY(-5deg) rotateX(1.6deg); } 50% { transform: rotateY(5deg) rotateX(-1.6deg); } }

/* A strategy card called out across the table. */
.ti4-splash { animation: ti4-splash 2100ms var(--e-inout) both; }
@keyframes ti4-splash { 0% { opacity: 0; } 9% { opacity: 1; } 76% { opacity: 1; } 100% { opacity: 0; } }
.ti4-splash-band { animation: ti4-splash-band 620ms var(--e-out) both; }
@keyframes ti4-splash-band { from { transform: scaleX(0); } to { transform: none; } }
.ti4-splash-icon { animation: ti4-splash-icon 760ms var(--e-spring) 60ms both; }
@keyframes ti4-splash-icon { from { opacity: 0; transform: scale(2.3) rotate(-16deg); } to { opacity: 1; transform: none; } }
.ti4-splash-text { animation: ti4-splash-text 620ms var(--e-out) var(--d, 140ms) both; }
@keyframes ti4-splash-text { from { opacity: 0; transform: translateX(46px); } to { opacity: 1; transform: none; } }

@keyframes ti4-breathe-soft {
  0%, 100% { box-shadow: 0 0 0 0 rgba(201,162,75,0.34); }
  50%      { box-shadow: 0 0 0 7px rgba(201,162,75,0); }
}
.ti4-breathe-soft { animation: ti4-breathe-soft 2.6s ease-out infinite; }
@keyframes ti4-breathe-energy {
  0%, 100% { box-shadow: 0 12px 30px rgba(70,214,230,.22), 0 0 0 0 rgba(70,214,230,.45), inset 0 1px 0 rgba(255,255,255,.4); }
  50%      { box-shadow: 0 12px 34px rgba(70,214,230,.34), 0 0 0 10px rgba(70,214,230,0), inset 0 1px 0 rgba(255,255,255,.4); }
}
.ti4-breathe-energy { animation: ti4-breathe-energy 2.2s ease-out infinite; }
@keyframes ti4-ring-pulse {
  0%, 100% { opacity: 1; stroke-width: 3; }
  50%      { opacity: 0.45; stroke-width: 2; }
}
.ti4-ring-pulse { animation: ti4-ring-pulse 2.4s ease-in-out infinite; }
.ti4-ring-march { animation: ti4-march 1.6s linear infinite; }
@keyframes ti4-march { to { stroke-dashoffset: -26; } }
.ti4-rise { animation: ti4-rise 280ms ease-out both; }
.ti4-toast { animation: ti4-toast 420ms var(--e-spring) both; }
.ti4-pop { animation: ti4-pop 500ms cubic-bezier(.2,1.3,.4,1) both; }
.ti4-float { animation: ti4-float 6s ease-in-out infinite; }
@keyframes ti4-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.ti4-spin-slow { animation: ti4-spin 60s linear infinite; }
@keyframes ti4-spin { to { transform: rotate(1turn); } }

/* Modal: the veil fades, the panel lifts into place. */
.ti4-veil { animation: ti4-fade 260ms ease-out both; }
.ti4-modal { animation: ti4-modal 520ms var(--e-soft) both; }
@keyframes ti4-modal { from { opacity: 0; transform: translateY(26px) scale(.94); } to { opacity: 1; transform: none; } }

/* A checkbox tick draws itself. */
.ti4-tick path { stroke-dasharray: 48; stroke-dashoffset: 48; animation: ti4-tick 360ms var(--e-out) 60ms forwards; }
@keyframes ti4-tick { to { stroke-dashoffset: 0; } }
.ti4-check-on { animation: ti4-check 460ms var(--e-spring) both; }
@keyframes ti4-check { from { transform: scale(.6); } to { transform: none; } }

/* The turn passing to a seat. */
.ti4-seat-on { animation: ti4-seat-on 700ms var(--e-spring) both; }
@keyframes ti4-seat-on { 0% { filter: brightness(1); } 30% { filter: brightness(1.7) drop-shadow(0 0 14px rgba(233,209,145,.7)); } 100% { filter: none; } }
.ti4-menu-glyph svg, .ti4-menu-chev { transition: transform 620ms var(--e-spring); }
.ti4-menu-card.ti4-down .ti4-menu-glyph svg { transform: rotate(-14deg) scale(1.14); }
.ti4-menu-card.ti4-down .ti4-menu-chev { transform: translateX(6px); }
@media (hover: hover) {
  .ti4-menu-card:hover .ti4-menu-glyph svg { transform: rotate(-8deg) scale(1.08); }
  .ti4-menu-card:hover .ti4-menu-chev { transform: translateX(4px); }
}
.ti4-draw { animation: ti4-draw 1800ms var(--e-out) var(--d, 300ms) both; }
@keyframes ti4-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.ti4-grow { transform-origin: left center; animation: ti4-grow 1300ms var(--e-out) var(--d, 300ms) both; }
@keyframes ti4-grow { from { transform: scaleX(0); } to { transform: none; } }
.ti4-watermark::before {
  content: attr(data-n); position: absolute; right: 12px; top: -20px; pointer-events: none;
  font-family: 'Cinzel', Georgia, serif; font-size: 120px; font-weight: 700; line-height: 1;
  color: var(--wm); opacity: .09;
}
.ti4-shock { position: absolute; inset: 0; border-radius: 50%; border: 2px solid ${T.amberHi}; pointer-events: none; animation: ti4-shock 900ms var(--e-out) both; }
@keyframes ti4-shock { from { transform: scale(.5); opacity: .95; } to { transform: scale(2.4); opacity: 0; } }

/* The seat lights as the comet reaches it, not before. */
.ti4-shock-land { animation: ti4-shock-late 900ms var(--e-out) 460ms both; }

/* Art arriving behind the active player. */
.ti4-art-in { animation: ti4-art-in 1100ms var(--e-out) both; }
@keyframes ti4-art-in { from { opacity: 0; transform: scale(1.12); } to { opacity: 1; transform: none; } }
.ti4-kenburns { animation: ti4-kenburns 24s ease-in-out infinite alternate; }
@keyframes ti4-kenburns { from { transform: scale(1.02) translateY(0); } to { transform: scale(1.1) translateY(-3%); } }

/* ---------- the phase curtain ----------
   One slow push in, the whole way through. Nothing here ever turns round. */
.ti4-curtain { animation: ti4-curtain 2750ms linear both; }
@keyframes ti4-curtain { 0% { opacity: 0; } 30% { opacity: 1; } 66% { opacity: 1; } 100% { opacity: 0; } }
.ti4-curtain-push { animation: ti4-curtain-push 2900ms cubic-bezier(.25,.4,.6,.9) both; }
@keyframes ti4-curtain-push { from { transform: scale(.965); } to { transform: scale(1.03); } }
.ti4-horizon { animation: ti4-horizon 2900ms cubic-bezier(.2,.5,.5,1) both; }
@keyframes ti4-horizon { from { transform: translateY(9%); } to { transform: none; } }
.ti4-curtain-line { animation: ti4-curtain-line 1900ms cubic-bezier(.2,.6,.2,1) 260ms both; }
@keyframes ti4-curtain-line { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }

/* ---------- the draft reveal ---------- */
.ti4-reveal-veil { animation: ti4-fade 460ms ease-out 180ms both; }
.ti4-rays {
  animation: ti4-fade 1000ms ease-out 1000ms both, ti4-spin 70s linear infinite;
  -webkit-mask-image: radial-gradient(circle, #000 0%, rgba(0,0,0,.45) 34%, transparent 72%);
  mask-image: radial-gradient(circle, #000 0%, rgba(0,0,0,.45) 34%, transparent 72%);
}
.ti4-card-enter { animation: ti4-card-enter 680ms var(--e-soft) var(--d, 260ms) both; }
@keyframes ti4-card-enter {
  from { opacity: 0; transform: perspective(1200px) translateY(170px) scale(.4) rotateX(32deg); }
  to { opacity: 1; transform: perspective(1200px); }
}
.ti4-card-flip { transform-style: preserve-3d; -webkit-transform-style: preserve-3d; animation: ti4-card-flip 980ms cubic-bezier(.55,0,.25,1) 800ms both; }
@keyframes ti4-card-flip {
  0% { transform: rotateY(180deg); }
  72% { transform: rotateY(-9deg); }
  86% { transform: rotateY(3deg); }
  100% { transform: rotateY(0); }
}
.ti4-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.ti4-face-back { transform: rotateY(180deg); }
.ti4-card-tilt { transition: transform 600ms var(--e-out); will-change: transform; }
.ti4-foil {
  background: linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,240,200,.38) 44%, rgba(160,230,255,.30) 50%, rgba(255,160,230,.24) 56%, rgba(255,255,255,0) 70%);
  background-size: 300% 300%; mix-blend-mode: color-dodge; opacity: .9;
  animation: ti4-foil 1600ms var(--e-inout) var(--foil, 1520ms) both;
}
@keyframes ti4-foil { from { background-position: 100% 100%; opacity: 0; } 20% { opacity: .9; } to { background-position: 0% 0%; opacity: 0; } }
.ti4-flash { animation: ti4-flash 1000ms ease-out 1180ms both; }
@keyframes ti4-flash { 0% { opacity: 0; } 12% { opacity: .85; } 100% { opacity: 0; } }
.ti4-spark { position: absolute; left: 50%; top: 50%; width: var(--s, 6px); height: var(--s, 6px); margin: calc(var(--s, 6px) / -2); border-radius: 50%; opacity: 0;
  animation: ti4-spark var(--t, 1100ms) var(--e-out) calc(1220ms + var(--d, 0ms)) both; }
@keyframes ti4-spark {
  0% { opacity: 1; transform: rotate(var(--a)) translateX(0) scale(1); }
  100% { opacity: 0; transform: rotate(var(--a)) translateX(var(--r)) scale(.2); }
}
.ti4-stamp { animation: ti4-stamp 640ms var(--e-spring) 1420ms both; }
@keyframes ti4-stamp { from { opacity: 0; transform: scale(2.4) rotate(-14deg); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
.ti4-stamp-ring { animation: ti4-shock-late 1000ms var(--e-out) 1560ms both; }
/* invisible while it waits its turn, unlike a plain shock ring */
@keyframes ti4-shock-late { 0% { transform: scale(.5); opacity: 0; } 1% { opacity: .95; } 100% { transform: scale(2.4); opacity: 0; } }
.ti4-name-in { animation: ti4-name-in 1100ms var(--e-out) 1520ms both; }
@keyframes ti4-name-in { from { opacity: 0; letter-spacing: .42em; filter: blur(6px); } to { opacity: 1; letter-spacing: .04em; filter: blur(0); } }
.ti4-late { animation: ti4-in 700ms var(--e-out) var(--d, 1760ms) both; }
/* Tap the reveal to skip straight to the end of it. */
.ti4-skip .ti4-reveal-veil, .ti4-skip .ti4-card-enter, .ti4-skip .ti4-card-flip, .ti4-skip .ti4-foil, .ti4-skip .ti4-stamp,
.ti4-skip .ti4-name-in, .ti4-skip .ti4-late, .ti4-skip .ti4-flash, .ti4-skip .ti4-spark, .ti4-skip .ti4-stamp-ring {
  animation-delay: 0ms !important; animation-duration: 1ms !important;
}
.ti4-skip .ti4-rays { animation-delay: 0ms, 0ms !important; }

/* Picking from a dealt hand. */
.ti4-pick { transition: transform 420ms var(--e-spring), filter 360ms, opacity 360ms, box-shadow 360ms; }
.ti4-locked-stamp { animation: ti4-stamp-quick 520ms var(--e-spring) both; }
@keyframes ti4-stamp-quick { from { opacity: 0; transform: translate(-50%, -50%) scale(2) rotate(-18deg); } to { opacity: 1; transform: translate(-50%, -50%) rotate(-8deg); } }

/* The ribbon of factions on the home screen. */
.ti4-marquee { animation: ti4-marquee var(--dur, 90s) linear infinite; }
@keyframes ti4-marquee { to { transform: translateX(-50%); } }

/* Confetti for the winner. */
.ti4-confetti { position: absolute; top: -12px; width: 8px; height: 13px; border-radius: 2px; opacity: 0;
  animation: ti4-confetti var(--t, 3.2s) cubic-bezier(.2,.6,.4,1) var(--d, 0ms) both; }
@keyframes ti4-confetti {
  0% { opacity: 0; transform: translate3d(0, 0, 0) rotate(0); }
  8% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(var(--x), 105vh, 0) rotate(var(--rot)); }
}

/* ---------- screen transitions ----------
   View Transitions where the browser has them (Safari 18 and on): the old
   screen recedes and blurs while the new one settles in. The galaxy is part
   of the root and simply stays put underneath. */
::view-transition-old(root), ::view-transition-new(root) { animation: none; }
::view-transition-group(screen) { animation-duration: 560ms; }
/* The curtain announces the change, so it has to sit above it. Left in the
   root it was painted underneath the incoming screen. */
html[data-nav="forward"]::view-transition-old(screen) { animation: ti4-vt-out-fwd 300ms cubic-bezier(.4,0,1,1) both; }
html[data-nav="forward"]::view-transition-new(screen) { animation: ti4-vt-in-fwd 560ms var(--e-out) 70ms both; }
html[data-nav="back"]::view-transition-old(screen) { animation: ti4-vt-out-back 300ms cubic-bezier(.4,0,1,1) both; }
html[data-nav="back"]::view-transition-new(screen) { animation: ti4-vt-in-back 560ms var(--e-out) 70ms both; }
html[data-nav="fade"]::view-transition-old(screen) { animation: ti4-vt-fade-out 200ms ease-in both; }
html[data-nav="fade"]::view-transition-new(screen) { animation: none; }
/* Going forward, everything comes towards you; going back, it recedes. */
@keyframes ti4-vt-out-fwd { to { opacity: 0; transform: scale(1.025); } }
@keyframes ti4-vt-in-fwd { from { opacity: 0; transform: scale(.975); } }
@keyframes ti4-vt-out-back { to { opacity: 0; transform: scale(.975); } }
@keyframes ti4-vt-in-back { from { opacity: 0; transform: scale(1.025); } }
@keyframes ti4-vt-fade-out { to { opacity: 0; } }
/* Without View Transitions a new screen still rises in. */
.ti4-screen-in { animation: ti4-in 560ms var(--e-out) both; }

@media (prefers-reduced-motion: reduce) {
  .ti4-breathe-soft { animation: none; box-shadow: 0 0 0 3px rgba(201,162,75,0.3); }
  .ti4-breathe-energy, .ti4-ring-pulse, .ti4-ring-march, .ti4-float, .ti4-sway, .ti4-spin-slow, .ti4-kenburns, .ti4-marquee, .ti4-sheen::after { animation: none; }
  .ti4-slide, .ti4-lane-fill { transition: none; }
  .ti4-roll-up, .ti4-roll-down, .ti4-splash-band, .ti4-splash-icon, .ti4-splash-text,
  .ti4-rise, .ti4-toast, .ti4-pop, .ti4-in, .ti4-in-scale, .ti4-in-left, .ti4-in-fade, .ti4-deal, .ti4-num-pop,
  .ti4-veil, .ti4-modal, .ti4-check-on, .ti4-seat-on, .ti4-art-in, .ti4-card-enter, .ti4-card-flip, .ti4-stamp,
  .ti4-name-in, .ti4-late, .ti4-locked-stamp, .ti4-screen-in, .ti4-curtain-line, .ti4-curtain-push, .ti4-horizon { animation-duration: 1ms; animation-delay: 0ms; }
  .ti4-tick path { animation: none; stroke-dashoffset: 0; }
  .ti4-draw, .ti4-grow { animation: none; }
  .ti4-rays, .ti4-foil, .ti4-flash, .ti4-spark, .ti4-shock, .ti4-stamp-ring, .ti4-confetti, .ti4-ripple { display: none; }
  .ti4-sheen-text { animation: none; }
  .ti4-root button, .ti4-pick { transition: none; }
}
    `}</style>
  );
}

/* ============================================================
   MOTION RUNTIME
   ============================================================ */
const VT_SUPPORTED = typeof document !== "undefined" && typeof document.startViewTransition === "function";
const reducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* The journey between phases. Long enough to feel like distance; a tap on the
   title cuts it short. */
const VOYAGE = { out: 650, hold: 2550, in: 1200 };
const CAN_TRAVEL = typeof Element !== "undefined" && typeof Element.prototype.animate === "function";

/* Change screens inside a View Transition when the browser has them: the
   update is flushed synchronously so the browser can snapshot either side.
   Anywhere else, including the test harness, it is a plain call. */
function transition(update, kind = "forward") {
  const doc = typeof document !== "undefined" ? document : null;
  const flush = typeof ReactDOM !== "undefined" && ReactDOM && ReactDOM.flushSync;
  if (!doc || typeof doc.startViewTransition !== "function" || !flush || reducedMotion()) { update(); return; }
  const root = doc.documentElement;
  let ran = false;
  try {
    root.dataset.nav = kind;
    const vt = doc.startViewTransition(() => { ran = true; flush(update); });
    const clear = () => { if (root.dataset.nav === kind) delete root.dataset.nav; };
    vt.finished.then(clear, clear);
  } catch (e) {
    if (!ran) update();
  }
}

/* Touch feedback for every button in the app, from one delegated listener:
   the press scale (iOS ignores :active without a touch handler) and a ripple
   of light from the point of contact. Pure DOM, no React state, so a press
   never costs a render. */
function useTouchFeedback() {
  useEffect(() => {
    if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
    const down = (e) => {
      const b = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty("--press", r.width > 420 ? "0.985" : r.width > 200 ? "0.97" : "0.93");
      b.classList.add("ti4-down");
      if (reducedMotion() || b.hasAttribute("data-noripple")) return;
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const host = document.createElement("span");
      host.className = "ti4-ripple-host";
      const dot = document.createElement("span");
      dot.className = "ti4-ripple";
      /* a big card needs far less light than a small button to say the same */
      dot.style.cssText = `width:${d}px;height:${d}px;left:${x}px;top:${y}px;--glow:${r.width * r.height > 24000 ? 0.16 : 0.42}`;
      host.appendChild(dot);
      b.appendChild(host);
      const gone = () => { if (host.parentNode) host.parentNode.removeChild(host); };
      dot.addEventListener("animationend", gone, { once: true });
      setTimeout(gone, 1200);
    };
    const up = () => {
      document.querySelectorAll(".ti4-down").forEach((el) => el.classList.remove("ti4-down"));
    };
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointercancel", up, { passive: true });
    window.addEventListener("blur", up);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
    };
  }, []);
}

/* A tiny synthesiser for the draft, so the dial clicks past each slice and
   a reveal lands with a chord. Nothing is loaded: every sound is made on the
   spot. The audio session is "ambient", so the iPad's silent switch mutes
   it. Only the draft makes a sound, and it has its own toggle. */
const Sound = (() => {
  let ctx = null;
  let enabled = true;
  let lastTick = 0;
  let noiseBuf = null;
  const AC = () => (typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null);
  function ac() {
    if (!enabled || !AC()) return null;
    if (!ctx) {
      try {
        if (typeof navigator !== "undefined" && navigator.audioSession) navigator.audioSession.type = "ambient";
        ctx = new (AC())();
      } catch (e) { return null; }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  function out(c, peak) {
    const g = c.createGain();
    g.gain.value = peak;
    g.connect(c.destination);
    return g;
  }
  function tone(c, freq, at, attack, decay, peak, type = "sine", glideTo) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + attack + decay);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    o.connect(g);
    g.connect(c.destination);
    o.start(at);
    o.stop(at + attack + decay + 0.05);
  }
  function noise(c, at, dur, peak, f0, f1, q = 1.2) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, at);
    f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(at);
    src.stop(at + dur + 0.05);
  }
  return {
    get on() { return enabled; },
    set(v) { enabled = !!v; if (!enabled && ctx && ctx.state === "running") ctx.suspend().catch(() => {}); },
    unlock() { ac(); },
    tick(pitch = 1) {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      if (t - lastTick < 0.03) return;
      lastTick = t;
      tone(c, 2300 * pitch, t, 0.001, 0.03, 0.05, "triangle");
      tone(c, 900 * pitch, t, 0.001, 0.02, 0.03, "square");
    },
    whoosh() {
      const c = ac();
      if (!c) return;
      noise(c, c.currentTime, 0.75, 0.16, 260, 3200, 0.9);
    },
    reveal() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      tone(c, 62, t, 0.005, 1.1, 0.22, "sine", 44);
      noise(c, t, 0.5, 0.08, 4000, 900, 0.7);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone(c, f, t + 0.05 + i * 0.045, 0.01, 1.7 - i * 0.15, 0.045, i % 2 ? "triangle" : "sine");
      });
    },
    lock() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      tone(c, 880, t, 0.004, 0.18, 0.05, "triangle");
      tone(c, 1318.5, t + 0.07, 0.004, 0.3, 0.05, "sine");
    },
  };
})();

/* ============================================================
   UI PRIMITIVES
   ============================================================ */
/* A number that turns over when it changes. What it turned from is kept in a
   ref and settled during render, so a clock tick part-way through never cuts
   the movement short. */
function Roll({ value }) {
  const last = useRef({ value, from: null });
  if (last.current.value !== value) last.current = { value, from: last.current.value };
  const { from } = last.current;
  return (
    <span className="ti4-roll">
      <span key={value} data-prev={from == null ? undefined : from} className={from == null ? undefined : value > from ? "ti4-roll-up" : "ti4-roll-down"}>
        {value}
      </span>
    </span>
  );
}

/* Sends a copy of one element flying to another along a shallow arc, then
   sparks where it lands. Pure DOM on a throwaway node: nothing in the game
   waits for it, and undo never sees it. */
function fly(from, to, color) {
  if (!from || !to || !from.cloneNode || !from.animate || reducedMotion()) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  const x1 = b.left + 28, y1 = b.top + b.height - 28;
  const ghost = from.cloneNode(true);
  ghost.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;z-index:75;pointer-events:none;will-change:transform;filter:drop-shadow(0 0 16px ${color})`;
  document.body.appendChild(ghost);
  const lift = Math.min(90, 26 + Math.hypot(x1 - x0, y1 - y0) * 0.16);
  const frames = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12, e = t * t * (3 - 2 * t);
    const x = (x1 - x0) * e, y = (y1 - y0) * e - lift * Math.sin(Math.PI * e);
    frames.push({ transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(1 + 0.28 * Math.sin(Math.PI * t) - 0.5 * e).toFixed(3)})`, opacity: k === 12 ? 0 : 1 });
  }
  const land = () => {
    if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
    const ring = document.createElement("span");
    ring.style.cssText = `position:fixed;left:${x1 - 24}px;top:${y1 - 24}px;width:48px;height:48px;border-radius:50%;border:2px solid ${color};box-shadow:0 0 22px ${color};z-index:75;pointer-events:none`;
    document.body.appendChild(ring);
    ring.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: "scale(2.6)", opacity: 0 }], { duration: 620, easing: "cubic-bezier(.16,1,.3,1)" })
      .onfinish = () => ring.parentNode && ring.parentNode.removeChild(ring);
  };
  ghost.animate(frames, { duration: 520, easing: "linear" }).onfinish = land;
}

/* Drawn icons rather than glyph characters, so nothing depends on
   which dingbat the device happens to render as coloured emoji. */
const ICONS = {
  undo: <><path d="M18 15 7 26l11 11" /><path d="M7 26h25a13 13 0 0 1 0 26h-9" /></>,
  redo: <><path d="M42 15 53 26 42 37" /><path d="M53 26H28a13 13 0 0 0 0 26h9" /></>,
  menu: <><path d="M10 20h40" /><path d="M10 30h40" /><path d="M10 40h40" /></>,
  pause: <><path d="M23 15v30" /><path d="M37 15v30" /></>,
  play: <path d="M23 14 47 30 23 46Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />,
  check: <path d="M13 31 25 43 47 18" />,
  chevronRight: <path d="M24 15 39 30 24 45" />,
  chevronLeft: <path d="M36 15 21 30 36 45" />,
  chevronDown: <path d="M15 24 30 39 45 24" />,
  alert: <><path d="M30 13v21" /><circle cx="30" cy="45" r="2.6" fill="currentColor" stroke="none" /></>,
  warn: <><path d="M30 10 54 50H6Z" /><path d="M30 25v11" /><circle cx="30" cy="43" r="2.6" fill="currentColor" stroke="none" /></>,
  diamond: <path d="M30 15 45 30 30 45 15 30Z" fill="currentColor" stroke="none" />,
  diamondOpen: <path d="M30 15 45 30 30 45 15 30Z" />,
  clock: <><circle cx="30" cy="30" r="20" /><path d="M30 17v14l10 6" /></>,
  soundOn: <><path d="M10 24h9l12-10v32L19 36h-9Z" fill="currentColor" stroke="none" /><path d="M39 22a11 11 0 0 1 0 16" /><path d="M45 16a19 19 0 0 1 0 28" /></>,
  soundOff: <><path d="M10 24h9l12-10v32L19 36h-9Z" fill="currentColor" stroke="none" /><path d="M40 23l12 14" /><path d="M52 23 40 37" /></>,
  battle: <><path d="M17 43 45 15" /><path d="M13 36l11 11" /><path d="M11 49l5-5" /><path d="M43 43 15 15" /><path d="M36 47l11-11" /><path d="M49 49l-5-5" /></>,
};

function Icon({ name, size = 18, color = "currentColor", width = 5, style }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} style={{ display: "block", flex: "none", color, ...style }} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name] || null}
      </g>
    </svg>
  );
}

/* The draft's sound switch, remembered on this device. */
function SoundToggle() {
  const [on, setOn] = useState(Sound.on);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = window.storage && (await window.storage.get("ti4:sound:v1"));
        if (alive && r && (r.value === "0" || r.value === "1")) { Sound.set(r.value === "1"); setOn(r.value === "1"); }
      } catch (e) { /* default on */ }
    })();
    return () => { alive = false; };
  }, []);
  const flip = () => {
    const next = !on;
    Sound.set(next);
    setOn(next);
    if (next) { Sound.unlock(); Sound.tick(); }
    try { if (window.storage) window.storage.set("ti4:sound:v1", next ? "1" : "0"); } catch (e) {}
  };
  return (
    <button
      onClick={flip}
      aria-label={on ? "Sound on" : "Sound off"}
      aria-pressed={on}
      title={on ? "Sound on" : "Sound off"}
      style={{
        width: 44, height: 44, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
        border: `1px solid ${on ? T.edgeUp : T.edge}`, color: on ? T.amberHi : T.faint,
        background: on ? "rgba(201,162,75,0.10)" : "transparent",
      }}
    >
      <Icon name={on ? "soundOn" : "soundOff"} size={18} width={4.5} />
    </button>
  );
}

function Eyebrow({ children, style }) {
  return (
    <div style={{ fontFamily: BODY, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: T.label, fontWeight: 600, ...style }}>
      {children}
    </div>
  );
}

const GOLD = `linear-gradient(180deg, ${T.amberHi}, ${T.amber} 55%, ${T.amberLo})`;

/* Gold lettering. `shine` runs a slow band of light across it. */
function GoldTitle({ children, size = 34, style, shine, className }) {
  return (
    <div
      className={[shine ? "ti4-sheen-text" : "", className || ""].join(" ").trim() || undefined}
      style={{
        fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: "0.06em",
        "--gold": GOLD,
        backgroundImage: shine ? undefined : GOLD,
        WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
        filter: "drop-shadow(0 0 22px rgba(201,162,75,0.16))",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Masthead({ eyebrow, title, sub, size, chars, children }) {
  const { w } = useViewport();
  /* Cinzel capitals run about 0.8em each at this tracking */
  const fit = Math.min(size, (w - 40) / ((chars || String(title).length) * 0.82));
  return (
    <div style={{ textAlign: "center" }}>
      {eyebrow && (
        <div className="ti4-in-fade" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 12 }}>
          <span className="ti4-curtain-line" style={{ height: 1, width: 46, background: `linear-gradient(90deg, transparent, ${T.amberLo})`, transformOrigin: "right" }} />
          <Eyebrow style={{ color: T.amber, letterSpacing: "0.42em" }}>{eyebrow}</Eyebrow>
          <span className="ti4-curtain-line" style={{ height: 1, width: 46, background: `linear-gradient(90deg, ${T.amberLo}, transparent)`, transformOrigin: "left" }} />
        </div>
      )}
      <div className="ti4-in" style={{ "--d": "60ms" }}>
        <GoldTitle size={fit} shine>{children || title}</GoldTitle>
      </div>
      {sub && (
        <div className="ti4-in" style={{ "--d": "140ms", fontFamily: BODY, color: T.dim, fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", marginTop: 12 }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function Btn({ children, onClick, tone = "quiet", size = "md", disabled, full, style, title, accent, shine, className, ...rest }) {
  const pads = { sm: "8px 13px", md: "12px 19px", lg: "16px 28px" };
  const fonts = { sm: 11.5, md: 12.5, lg: 14 };
  const solidBg = accent
    ? `linear-gradient(180deg, ${accent}, ${accent})`
    : "linear-gradient(180deg, #e8d296, #d3b266)";
  const tones = {
    solid: { bg: solidBg, fg: accent ? "#0b0d12" : "#1a1305", border: accent || "#d9bb74", shadow: "0 1px 2px rgba(0,0,0,0.5), 0 10px 24px -8px rgba(0,0,0,0.6)" },
    quiet: { bg: "rgba(0,0,0,0.32)", fg: T.ice, border: T.edge, shadow: "none" },
    /* The commonest action in the game, so it reads as a real button rather
       than a dark gap between the coloured strategy cards. */
    steel: { bg: "linear-gradient(180deg, #1d2942, #172135)", fg: T.ice, border: "rgba(233,209,145,0.34)", shadow: "0 1px 2px rgba(0,0,0,0.5)" },
    /* a strategy card's button: the same dark metal, its colour only in the
       number, the mark and the edge */
    card: { bg: accent ? `linear-gradient(180deg, ${mix(accent, "#131c2f", 0.8)}, ${mix(accent, "#0f1727", 0.86)})` : "none", fg: T.ice, border: accent ? hexA(accent, 0.6) : T.edge, shadow: "0 1px 2px rgba(0,0,0,0.5)" },
    ghost: { bg: "transparent", fg: T.dim, border: "rgba(201,162,75,0.10)", shadow: "none" },
    danger: { bg: "rgba(217,122,106,0.08)", fg: T.danger, border: "rgba(217,122,106,0.42)", shadow: "none" },
  };
  const t = tones[tone] || tones.quiet;
  /* Gold call-to-action buttons carry a slow sheen; coloured ones only on request. */
  const sheen = !disabled && (shine != null ? shine : tone === "solid" && !accent);
  return (
    <button
      {...rest}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title}
      className={[sheen ? "ti4-sheen" : size === "sm" ? "ti4-hit" : "", className || ""].join(" ").trim() || undefined}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9,
        padding: pads[size], minHeight: size === "sm" ? undefined : 44, fontSize: fonts[size], fontFamily: BODY, fontWeight: 600,
        letterSpacing: "0.13em", textTransform: "uppercase",
        background: t.bg, color: t.fg,
        border: `1px solid ${t.border}`, borderRadius: 9,
        boxShadow: disabled ? "none" : t.shadow,
        width: full ? "100%" : undefined,
        opacity: disabled ? 0.34 : 1,
        filter: disabled && tone === "solid" ? "grayscale(0.6) brightness(0.75)" : undefined,
        position: "relative",
        cursor: disabled ? "default" : "pointer",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Panel({ children, style, pad = 20, lift, className }) {
  return (
    <div
      className={className}
      style={{
        background: `linear-gradient(180deg, ${T.hullUp}, ${T.hull})`,
        border: `1px solid ${lift ? T.edgeUp : T.edge}`,
        borderRadius: 13,
        padding: pad,
        boxShadow: "0 22px 55px rgba(0,0,0,0.46), inset 0 1px 0 rgba(255,255,255,0.03)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Modal({ open, onClose, title, children, width = 640 }) {
  /* Closing from the veil, the Close button or Escape fades the panel out
     through a View Transition where there is one. */
  const close = useCallback(() => transition(onClose, "fade"), [onClose]);
  useEffect(() => {
    if (!open) return;
    Stage.veils++;
    return () => { Stage.veils--; };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, close]);
  if (!open) return null;
  return (
    <div
      onClick={close}
      className="ti4-veil"
      style={{
        position: "fixed", inset: 0, zIndex: 60, background: "rgba(2,4,9,0.8)",
        backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      }}
    >
      <div
        className="ti4-modal ti4-scroll"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: width, maxHeight: "88vh", overflowY: "auto",
          background: `linear-gradient(180deg, ${T.hullHi}, ${T.hullSolid})`,
          border: `1px solid ${T.edgeUp}`, borderRadius: 14, padding: 26,
          boxShadow: "0 44px 100px -18px rgba(0,0,0,0.85)",
        }}
      >
        {title && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 20 }}>
            <div style={{ fontFamily: DISPLAY, fontSize: 16, fontWeight: 600, color: T.ice, letterSpacing: "0.05em" }}>{title}</div>
            <Btn tone="ghost" size="sm" onClick={close}>Close</Btn>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function Rule({ label, style }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0 16px", ...style }}>
      {label && <Eyebrow>{label}</Eyebrow>}
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${T.edge}, transparent)` }} />
    </div>
  );
}

function Stepper({ value, onChange, min = 0, max = 99, big }) {
  const btn = (label, delta) => {
    const off = delta < 0 ? value <= min : value >= max;
    return (
      <button
        onClick={() => onChange(clamp(value + delta, min, max))}
        disabled={off}
        style={{
          width: big ? 50 : 44, height: big ? 50 : 44, borderRadius: 8,
          border: `1px solid ${T.edge}`, background: "rgba(0,0,0,0.32)", color: T.amber,
          fontSize: big ? 24 : 19, lineHeight: 1, fontWeight: 500,
          opacity: off ? 0.26 : 1, display: "flex", alignItems: "center", justifyContent: "center",
        }}
        aria-label={delta > 0 ? "increase" : "decrease"}
      >
        {label}
      </button>
    );
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
      {btn("\u2212", -1)}
      <div style={{ fontFamily: MONO, fontSize: big ? 30 : 22, minWidth: big ? 50 : 36, textAlign: "center", color: T.ice, fontWeight: 600 }}>
        <Roll value={value} />
      </div>
      {btn("+", +1)}
    </div>
  );
}

/* Checklist row. Deliberately chunky: these get tapped with a
   thumb from across a table, often by someone holding dice. */
function CheckRow({ index, label, checked, onToggle, h }) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: "flex", alignItems: "center", gap: 15, padding: h ? "3px 12px" : "15px 12px", minHeight: h, borderRadius: 9,
        textAlign: "left", width: "100%",
        background: checked ? "rgba(201,162,75,0.08)" : "transparent",
        borderBottom: `1px solid ${T.edge}`,
      }}
    >
      <span
        className={checked ? "ti4-check-on" : undefined}
        style={{
          width: 30, height: 30, flex: "none", borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center",
          border: `1px solid ${checked ? T.amber : T.edgeUp}`,
          background: checked ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : "rgba(0,0,0,0.3)",
          color: "#1a1305", fontSize: 17, fontWeight: 700,
        }}
      >
        {checked && <span className="ti4-tick" style={{ display: "flex" }}><Icon name="check" size={17} color="#1a1305" width={7} /></span>}
      </span>
      {index != null && (
        <span style={{ fontFamily: MONO, fontSize: 13, color: T.faint, width: 18, flex: "none" }}>{index}</span>
      )}
      <span style={{ fontFamily: BODY, fontSize: 16, lineHeight: 1.35, color: checked ? T.dim : T.ice, textDecoration: checked ? "line-through" : "none" }}>
        {label}
      </span>
    </button>
  );
}

function PlayerMark({ player, size = 34, showName, dim, style }) {
  const c = colorOf(player.colorId).hex;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 11, opacity: dim ? 0.4 : 1, ...style }}>
      <Sigil id={player.factionId} size={size} color={c} width={5.5} />
      {showName && (
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {player.name}
          </div>
          <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {factionLine(player)}
          </div>
        </div>
      )}
    </div>
  );
}

/* The race to the throne: a lane per player, their icon sliding along it as
   points land. The token rides a full-width carrier, so the distance is a
   percentage and nothing but a transform moves. */
function Lane({ player: p, limit, tok, lead }) {
  const c = colorOf(p.colorId).hex;
  const at = clamp(p.vp / limit, 0, 1);
  return (
    <div style={{ position: "relative", height: tok, padding: `0 ${tok / 2}px`, zIndex: p.vp === lead && p.vp > 0 ? 1 : 0 }} aria-hidden="true">
      <div style={{ position: "relative", height: "100%" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 6, marginTop: -3, borderRadius: 99, background: "rgba(0,0,0,0.45)", boxShadow: `inset 0 0 0 1px ${T.edge}`, overflow: "hidden" }}>
          <div className="ti4-lane-fill" style={{ width: "100%", height: "100%", transform: `scaleX(${at})`, background: `linear-gradient(90deg, ${hexA(c, 0.12)}, ${c})` }} />
        </div>
        {Array.from({ length: limit + 1 }).map((_, i) => (
          <span
            key={i}
            style={{
              position: "absolute", left: `${(i / limit) * 100}%`, top: "50%", width: 2, height: i === limit ? 16 : 6, marginLeft: -1, marginTop: i === limit ? -8 : -3,
              background: i === limit ? T.amber : i <= p.vp ? "rgba(4,6,13,0.55)" : "rgba(201,162,75,0.30)",
            }}
          />
        ))}
        <div className="ti4-slide" style={{ position: "absolute", inset: 0, transform: `translateX(${at * 100}%)` }}>
          <div style={{ position: "absolute", left: -tok / 2, top: 0, filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.8))" }}>
            <Crest factionId={p.factionId} color={c} size={tok} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Race({ state, compact }) {
  const lead = Math.max(...state.players.map((p) => p.vp));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? 7 : 11 }}>
      {state.players.map((p) => <Lane key={p.id} player={p} limit={state.options.vpLimit} tok={compact ? 26 : 32} lead={lead} />)}
    </div>
  );
}

/* The foot of a checklist phase: how far along, and the way on. One line,
   because the height belongs to the lists. */
function PhaseFoot({ done, total, note, narrow, children }) {
  return (
    <div style={{ marginTop: 14, flex: "none", display: "flex", flexDirection: narrow ? "column" : "row", alignItems: "center", justifyContent: "space-between", gap: narrow ? 12 : 20 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: narrow ? "center" : "flex-start", gap: 9, minWidth: 0 }}>
        <Progress done={done} total={total} />
        <span style={{ fontFamily: BODY, fontSize: 12, color: done === total ? T.amberHi : T.faint, transition: "color 300ms", textAlign: narrow ? "center" : "left" }}>
          {done} of {total} steps done{note ? `. ${note}` : ""}
        </span>
      </div>
      {children}
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <button onClick={() => onChange(!value)} aria-pressed={!!value} style={{ display: "flex", alignItems: "center", gap: 11, minHeight: 44 }}>
      <div
        style={{
          width: 46, height: 26, borderRadius: 20, padding: 2,
          background: value ? `linear-gradient(90deg, rgba(201,162,75,0.28), rgba(201,162,75,0.5))` : "rgba(0,0,0,0.35)",
          border: `1px solid ${value ? T.amber : T.edge}`,
          display: "flex", justifyContent: "flex-start",
          transition: "background 260ms, border-color 260ms",
        }}
      >
        <div
          style={{
            width: 20, height: 20, borderRadius: 99,
            background: value ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : "linear-gradient(180deg,#6b7488,#3c4457)",
            boxShadow: value ? "0 2px 5px rgba(0,0,0,0.5), 0 0 12px rgba(233,209,145,0.55)" : "0 2px 5px rgba(0,0,0,0.5)",
            transform: `translateX(${value ? 20 : 0}px)`,
            transition: "transform 420ms var(--e-spring), background 260ms, box-shadow 260ms",
          }}
        />
      </div>
      <span style={{ fontFamily: BODY, fontSize: 13, color: value ? T.ice : T.dim }}>{label}</span>
    </button>
  );
}
/* ============================================================
   HOME
   ============================================================ */
function MenuCard({ glyph, title, desc, onClick, tone, badge, delay = 0, art }) {
  return (
    <div className="ti4-in" style={{ "--d": `${delay}ms` }}>
    <button
      onClick={onClick}
      className="ti4-menu-card"
      style={{
        display: "flex", alignItems: "center", gap: 20, textAlign: "left", width: "100%",
        padding: "22px 24px", borderRadius: 14, position: "relative", minHeight: 108, overflow: "hidden", isolation: "isolate",
        background: tone === "primary"
          ? "linear-gradient(180deg, rgba(201,162,75,0.14), rgba(201,162,75,0.05))"
          : `linear-gradient(180deg, ${T.hullUp}, ${T.hull})`,
        border: `1px solid ${tone === "primary" ? T.edgeUp : T.edge}`,
        boxShadow: "0 18px 44px rgba(0,0,0,0.4)",
      }}
    >
      {/* a faction peering in from the right edge */}
      {art && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute", top: 0, bottom: 0, right: 0, width: "42%", zIndex: -1, pointerEvents: "none",
            WebkitMaskImage: "linear-gradient(90deg, transparent 4%, #000 90%)", maskImage: "linear-gradient(90deg, transparent 4%, #000 90%)",
          }}
        >
          <FactionArt id={art} className="ti4-kenburns" style={{ position: "absolute", inset: 0, opacity: 0.74 }} aspect={2.5} />
        </div>
      )}
      <div
        className="ti4-menu-glyph"
        style={{
          width: 58, height: 58, flex: "none", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
          border: `1px solid ${T.edge}`, background: "rgba(0,0,0,0.32)",
        }}
      >
        {glyph}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontFamily: DISPLAY, fontSize: 19, fontWeight: 600, color: T.ice, letterSpacing: "0.03em" }}>{title}</span>
          {badge && (
            <span style={{ fontFamily: MONO, fontSize: 11, color: T.amber, border: `1px solid ${T.edge}`, borderRadius: 5, padding: "2px 7px" }}>
              {badge}
            </span>
          )}
        </div>
        <div style={{ fontFamily: BODY, fontSize: 13.5, color: T.dim, marginTop: 5, lineHeight: 1.45, maxWidth: 400, textShadow: "0 1px 6px rgba(4,6,13,0.9)" }}>{desc}</div>
      </div>
      <span className="ti4-menu-chev" style={{ display: "flex", flex: "none" }}>
        <Icon name="chevronRight" size={17} color={T.amberLo} width={6} />
      </span>
    </button>
    </div>
  );
}

const GLYPH = {
  play: (
    <svg viewBox="0 0 100 100" width="30" height="30" fill="none" stroke={T.amberHi} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="8" /><path d="M50 10v10M50 80v10M10 50h10M80 50h10" />
    </svg>
  ),
  draft: (
    <svg viewBox="0 0 100 100" width="30" height="30" fill="none" stroke={T.amberHi} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="50" cy="54" r="30" /><path d="M50 24V54l20 14" /><path d="M50 8 42 22h16Z" />
    </svg>
  ),
  archive: (
    <svg viewBox="0 0 100 100" width="30" height="30" fill="none" stroke={T.amberHi} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 30h68v54H16Z" /><path d="M10 16h80v14H10Z" /><path d="M40 48h20" />
    </svg>
  ),
  resume: (
    <svg viewBox="0 0 100 100" width="30" height="30" fill="none" stroke={T.amberHi} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="50" cy="50" r="32" /><path d="M40 34l26 16-26 16Z" />
    </svg>
  ),
};

function Home({ onNewGame, onDraft, onArchive, onResume, resumable, archiveCount }) {
  const [codex, setCodex] = useState(false);
  /* A different face peers out of each card on every visit. */
  const faces = useMemo(() => {
    const pool = [...FACTIONS].sort(() => Math.random() - 0.5);
    return pool.slice(0, 4).map((f) => f.id);
  }, []);
  const resumeFaction = resumable && resumable.present.players[0] ? resumable.present.players[0].factionId : null;
  let d = 200;
  const next = () => (d += 80);
  return (
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", position: "relative", zIndex: 2 }}>
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "32px 20px 30px" }}>
      <div style={{ width: "100%", maxWidth: 700, margin: "0 auto" }}>
        <Masthead eyebrow="Twilight Imperium IV" title="EXTRACOMPUTER" sub="Draft · Track · Archive" size={56}>
          {/* Mecatol itself stands in for the O */}
        </Masthead>

        <div style={{ display: "flex", flexDirection: "column", gap: 13, marginTop: 38 }}>
          {resumable && (
            <MenuCard
              tone="primary"
              glyph={GLYPH.resume}
              title="Resume game"
              badge={`Round ${resumable.present.round}`}
              desc={`${resumable.present.players.length} players, ${resumable.present.phase} phase. Saved ${new Date(resumable.at).toLocaleString()}.`}
              onClick={onResume}
              delay={next()}
              art={resumeFaction}
            />
          )}
          <MenuCard
            glyph={GLYPH.play}
            title="New game"
            desc="Seat the table, then track strategy, initiative, points and time through every round."
            onClick={onNewGame}
            delay={next()}
            art={faces[0]}
          />
          <MenuCard
            glyph={GLYPH.draft}
            title="Faction draft"
            desc="Spin the dial to deal each commander a hand of factions, then carry the picks straight into a game."
            onClick={onDraft}
            delay={next()}
            art={faces[1]}
          />
          <MenuCard
            glyph={GLYPH.archive}
            title="Archive"
            badge={archiveCount ? `${archiveCount} game${archiveCount === 1 ? "" : "s"}` : undefined}
            desc="Every finished game, with total hours at the table for each faction."
            onClick={onArchive}
            delay={next()}
            art={faces[2]}
          />
        </div>
      </div>

      <FactionRibbon onOpen={() => setCodex(true)} delay={next() + 120} />

    </div>
      <FactionCodex open={codex} onClose={() => setCodex(false)} />
    </div>
  );
}

/* All thirty, drifting past along the foot of the home screen. Tap it to
   open the codex. */
function FactionRibbon({ onOpen, delay = 0 }) {
  const strip = [...FACTIONS, ...FACTIONS];
  return (
    <div className="ti4-in-fade" style={{ "--d": `${delay}ms`, marginTop: 44 }}>
      <button
        onClick={onOpen}
        aria-label="Browse all 30 factions"
        data-noripple
        style={{
          display: "block", width: "100%", padding: "6px 0", overflow: "hidden",
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)",
          maskImage: "linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)",
        }}
      >
        <div className="ti4-marquee" style={{ display: "flex", gap: 10, width: "max-content", "--dur": "150s" }}>
          {strip.map((f, i) => (
            <FactionTile key={i} id={f.id} width={68} label={false} />
          ))}
        </div>
      </button>
      <div style={{ textAlign: "center", marginTop: 16, fontFamily: BODY, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: T.dim, lineHeight: 1.7 }}>
        30 factions · Base + Prophecy of Kings + Codex + Thunder&apos;s Edge · tap to browse
      </div>
    </div>
  );
}

/* Every faction's card, by expansion. Tap one to hold it up to the light. */
function FactionCodex({ open, onClose }) {
  const [focus, setFocus] = useState(null);
  const f = focus ? factionOf(focus) : null;
  const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 820;
  const vw = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 1180;
  const h = Math.round(clamp(Math.min(vh * 0.66, (vw - 40) / ART_RATIO), 260, 620));
  return (
    <>
      <Modal open={open} onClose={onClose} title="The factions" width={1000}>
        {EXPANSIONS.map((e, ei) => (
          <div key={e.key} style={{ marginBottom: 18 }}>
            <Rule label={`${e.name} · ${e.tag}`} style={{ margin: "4px 0 14px" }} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 14 }}>
              {FACTIONS.filter((x) => x.exp === e.key).map((x, i) => (
                <button
                  key={x.id}
                  onClick={() => transition(() => setFocus(x.id), "fade")}
                  aria-label={x.name}
                  className="ti4-deal"
                  style={{ "--d": `${ei * 120 + i * 35}ms`, display: "flex", justifyContent: "center", padding: 0 }}
                >
                  <FactionTile id={x.id} width={92} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </Modal>
      {f && (
        <div
          onClick={() => transition(() => setFocus(null), "fade")}
          className="ti4-veil"
          style={{
            position: "fixed", inset: 0, zIndex: 65, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22,
            background: `radial-gradient(ellipse 70% 60% at 50% 45%, ${hexA(f.c, 0.55)} 0%, rgba(4,6,13,0.94) 62%)`,
            padding: 20,
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <HoloCard id={f.id} height={h} enterDelay="0ms" />
          </div>
          <div className="ti4-in" style={{ "--d": "180ms", textAlign: "center" }}>
            <GoldTitle size={28}>{f.name}</GoldTitle>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
              <Sigil id={f.id} size={26} />
              <Eyebrow style={{ color: T.dim }}>{EXP_SHORT[f.exp]} · tap anywhere to close</Eyebrow>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================
   ARCHIVE
   ============================================================ */
function Stat({ k, v, sub, delay = 0 }) {
  return (
    <Panel pad={16} className="ti4-in" style={{ "--d": `${delay}ms`, textAlign: "center", flex: 1, minWidth: 130 }}>
      <Eyebrow>{k}</Eyebrow>
      <div style={{ fontFamily: DISPLAY, fontSize: 24, fontWeight: 600, color: T.ice, marginTop: 8 }}>{v}</div>
      {sub && <div style={{ fontFamily: BODY, fontSize: 11, color: T.faint, marginTop: 4 }}>{sub}</div>}
    </Panel>
  );
}

function Archive({ archive, onBack, onClear }) {
  const [confirm, setConfirm] = useState(false);
  const [view, setView] = useState("factions");
  const narrow = useViewport().w < NARROW;
  const totals = useMemo(() => factionTotals(archive), [archive]);
  const people = useMemo(() => commanderTotals(archive), [archive]);
  const totalMs = archive.reduce((n, g) => n + (g.durationMs || 0), 0);
  const avgMs = archive.length ? totalMs / archive.length : 0;
  const rows = view === "factions" ? totals : people;
  const maxRowMs = Math.max(1, ...rows.map((t) => t.totalMs));

  return (
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "32px 20px 48px", position: "relative", zIndex: 2 }}>
      <div style={{ maxWidth: 940, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 26 }}>
          <Btn tone="ghost" size="sm" onClick={onBack}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
          <div style={{ flex: 1 }} />
          {archive.length > 0 && <Btn tone="danger" size="sm" onClick={() => setConfirm(true)}>Clear archive</Btn>}
        </div>

        <Masthead eyebrow="Records" title="ARCHIVE" sub="Every finished game" size={34} />

        {archive.length === 0 ? (
          <Panel style={{ marginTop: 34, textAlign: "center", padding: "44px 26px" }}>
            <div style={{ fontFamily: DISPLAY, fontSize: 18, color: T.ice }}>Nothing recorded yet</div>
            <div style={{ fontFamily: BODY, fontSize: 13.5, color: T.dim, marginTop: 10, lineHeight: 1.6 }}>
              Finish a game and it lands here automatically, along with how long each faction spent at the table.
            </div>
          </Panel>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 30 }}>
              <Stat delay={160} k="Games" v={archive.length} sub={archive.some((g) => g.completed === false) ? `${archive.filter((g) => g.completed !== false).length} finished` : undefined} />
              <Stat delay={220} k="Hours played" v={fmtLong(totalMs)} />
              <Stat delay={280} k="Average game" v={fmtLong(avgMs)} />
              <Stat delay={340} k="Longest" v={fmtLong(Math.max(...archive.map((g) => g.durationMs || 0)))} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "26px 0 14px", flexWrap: "wrap" }}>
              <Eyebrow>Time at the table</Eyebrow>
              <div style={{ display: "flex", gap: 6 }}>
                {[{ id: "factions", label: "By faction" }, { id: "commanders", label: "By commander" }].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setView(t.id)}
                    style={{
                      padding: "0 14px", minHeight: 44, borderRadius: 7, fontFamily: BODY, fontSize: 11.5, fontWeight: 600,
                      letterSpacing: "0.12em", textTransform: "uppercase",
                      border: `1px solid ${view === t.id ? T.amber : T.edge}`,
                      color: view === t.id ? T.amberHi : T.dim,
                      background: view === t.id ? "rgba(201,162,75,0.12)" : "transparent",
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${T.edge}, transparent)` }} />
            </div>

            <Panel pad={8} key={view}>
              {rows.map((f, i) => {
                const meta = view === "factions" ? factionOf(f.factionId) : null;
                const label = view === "factions" ? (meta?.short || f.factionId) : f.name;
                return (
                  <div
                    key={label + i}
                    className="ti4-in-left"
                    style={{
                      "--d": `${Math.min(i, 12) * 45}ms`,
                      display: "flex", alignItems: "center", gap: 14, padding: "12px 12px",
                      borderBottom: i === rows.length - 1 ? "none" : `1px solid ${T.edge}`,
                    }}
                  >
                    {!narrow && <span style={{ fontFamily: MONO, fontSize: 12, color: T.faint, width: 20, flex: "none" }}>{i + 1}</span>}
                    {view === "factions"
                      ? <FactionTile id={f.factionId} width={34} label={false} />
                      : null}
                    <div style={{ width: narrow ? undefined : 140, flex: narrow ? 1 : "none", minWidth: 0 }}>
                      <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {label}
                      </div>
                      <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint }}>
                        {plural(f.games, "game")} · {plural(f.wins, "win")}
                      </div>
                      {narrow && (
                        <div style={{ height: 5, borderRadius: 99, marginTop: 8, background: "rgba(0,0,0,0.4)", overflow: "hidden" }}>
                          <div className="ti4-grow" style={{ width: `${(f.totalMs / maxRowMs) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${T.amberLo}, ${T.amberHi})` }} />
                        </div>
                      )}
                    </div>
                    <div style={{ display: narrow ? "none" : "block", flex: 1, minWidth: 60, height: 10, borderRadius: 99, background: "rgba(0,0,0,0.4)", border: `1px solid ${T.edge}`, overflow: "hidden" }}>
                      <div className="ti4-grow" style={{ "--d": `${200 + Math.min(i, 12) * 45}ms`, width: `${(f.totalMs / maxRowMs) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${T.amberLo}, ${T.amberHi})`, boxShadow: "0 0 10px rgba(233,209,145,0.35)" }} />
                    </div>
                    <div style={{ textAlign: "right", flex: "none", width: narrow ? "auto" : 196 }}>
                      <div style={{ fontFamily: MONO, fontSize: 15, color: T.amberHi, fontWeight: 600 }}>{fmtLong(f.totalMs)}</div>
                      <div style={{ fontFamily: BODY, fontSize: 10, color: T.faint }}>
                        {fmtLong(f.totalMs / f.games)} per game{f.turns && !narrow ? ` · ${fmtClock(f.totalMs / f.turns)} per turn` : ""}
                      </div>
                    </div>
                  </div>
                );
              })}
            </Panel>

            <Rule label="Games" />
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {archive.map((g, gi) => (
                <Panel key={g.id} pad={15} className="ti4-in" style={{ "--d": `${Math.min(gi, 10) * 50}ms` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ minWidth: 150 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice }}>
                          {new Date(g.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        {g.completed === false && (
                          <span style={{ fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint, border: `1px solid ${T.edge}`, borderRadius: 5, padding: "2px 6px" }}>
                            Unfinished
                          </span>
                        )}
                      </div>
                      <div style={{ fontFamily: BODY, fontSize: 11, color: T.faint, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                        {plural(g.rounds, "round")} · {fmtLong(g.durationMs)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 7, flexWrap: "wrap", flex: 1 }}>
                      {[...g.players]
                        .sort((a, b) => b.vp - a.vp)
                        .map((p, i) => {
                          const won = g.winnerFactionId === p.factionId;
                          return (
                            <div
                              key={i}
                              title={`${p.name} — ${factionOf(p.factionId)?.short}, ${p.vp} VP, ${fmtLong(p.totalMs)}`}
                              style={{
                                display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 7,
                                border: `1px solid ${won ? T.amber : T.edge}`,
                                background: won ? "rgba(201,162,75,0.12)" : "rgba(0,0,0,0.28)",
                              }}
                            >
                              <Sigil id={p.factionId} size={17} color={colorOf(p.colorId).hex} width={7} />
                              <span style={{ fontFamily: MONO, fontSize: 13, color: won ? T.amberHi : T.dim, fontWeight: 600 }}>{p.vp}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          </>
        )}
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear the archive" width={460}>
        <div style={{ fontFamily: BODY, fontSize: 14, color: T.dim, lineHeight: 1.6, marginBottom: 20 }}>
          This erases every recorded game and all faction time totals. It cannot be undone.
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn tone="ghost" onClick={() => setConfirm(false)}>Keep them</Btn>
          <Btn tone="danger" onClick={() => { onClear(); setConfirm(false); }}>Erase everything</Btn>
        </div>
      </Modal>
    </div>
  );
}
/* ============================================================
   FACTION DRAFT
   ============================================================ */
function hexA(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/* a blended towards b by k */
function mix(a, b, k) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
}

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "player";

/* ============================================================
   THE DIAL
   Built to look like the rest of the console rather than a party
   wheel: a dark disc with a machined gold bezel, slices washed in
   the faction colour instead of filled with it, and a Mecatol hub
   at the centre. Labels are measured and fitted to the space that
   actually exists, so nothing spills into the hub or off the rim.
   ============================================================ */
const Wheel = React.forwardRef(function Wheel({ list }, ref) {
  const cvRef = useRef(null);
  const wrapRef = useRef(null);
  const needleRef = useRef(null);
  /* hub: the faction under the needle, shown in the hub while it spins.
     blur: 0..1, how fast the dial is turning; labels fade with it. */
  const S = useRef({ angle: 0, hi: -1, list: [], CS: 0, DPR: 1, spinning: false, hub: null, blur: 0, kick: 0 });
  S.current.list = list;

  /* Largest size at which the label fits both the radial run and the
     slice's angular height; truncated with an ellipsis only as a last
     resort, which in practice happens on very crowded dials. */
  const fitLabel = useCallback((ctx, text, maxW, maxH) => {
    let size = Math.round(Math.min(16, Math.max(7, maxH)) * 2) / 2;
    const font = (px) => `600 ${px}px 'Chakra Petch', 'Segoe UI', system-ui, sans-serif`;
    ctx.font = font(size);
    while (size > 7 && ctx.measureText(text).width > maxW) {
      size -= 0.5;
      ctx.font = font(size);
    }
    let label = text;
    if (ctx.measureText(label).width > maxW) {
      while (label.length > 2 && ctx.measureText(label + "\u2026").width > maxW) label = label.slice(0, -1);
      label += "\u2026";
    }
    return { label, size };
  }, []);

  const draw = useCallback(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const { CS, angle, hi } = S.current;
    const items = S.current.list;
    if (!CS || !ctx) return;

    const c = CS / 2;
    const rOuter = CS / 2 - 2;
    const rBezel = rOuter * 0.885;
    const rHub = rOuter * 0.235;
    ctx.clearRect(0, 0, CS, CS);

    /* --- bezel: a dark machined ring, gold only at the edges --- */
    const bez = ctx.createLinearGradient(0, c - rOuter, 0, c + rOuter);
    bez.addColorStop(0, "#1b2942");
    bez.addColorStop(0.48, "#0a1120");
    bez.addColorStop(1, "#151f33");
    ctx.beginPath(); ctx.arc(c, c, rOuter, 0, Math.PI * 2); ctx.fillStyle = bez; ctx.fill();

    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      const big = k % 6 === 0;
      const r1 = rBezel + (big ? 2 : 5), r2 = rOuter - 3.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
      ctx.strokeStyle = big ? "rgba(233,209,145,0.75)" : "rgba(201,162,75,0.26)";
      ctx.lineWidth = big ? 1.6 : 1;
      ctx.stroke();
    }

    ctx.beginPath(); ctx.arc(c, c, rOuter - 0.75, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(201,162,75,0.70)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(c, c, rBezel + 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(201,162,75,0.34)"; ctx.lineWidth = 1; ctx.stroke();

    /* --- the disc itself --- */
    ctx.beginPath(); ctx.arc(c, c, rBezel, 0, Math.PI * 2); ctx.fillStyle = "#05080f"; ctx.fill();

    const n = items.length;
    if (n > 0) {
      const span = (Math.PI * 2) / n;
      const rIn = rHub + 7;
      const rOut = rBezel - 5;
      const rTextOuter = rOut - 12;
      const rMid = (rIn + rTextOuter) / 2;
      const chord = 2 * rMid * Math.sin(span / 2);

      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle);

      for (let i = 0; i < n; i++) {
        const a0 = i * span, a1 = a0 + span, mid = a0 + span / 2;
        const col = items[i].c || "#3a4a5a";
        const on = i === hi;

        /* a wash of the faction colour, deepest at the rim */
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rOut, a0, a1);
        ctx.closePath();
        const g = ctx.createRadialGradient(0, 0, rHub, 0, 0, rOut);
        g.addColorStop(0, "rgba(6,10,19,0.96)");
        g.addColorStop(0.62, hexA(col, 0.26));
        g.addColorStop(1, hexA(col, 0.42));
        ctx.fillStyle = g;
        ctx.fill();

        if (on) {
          ctx.fillStyle = "rgba(233,209,145,0.30)";
          ctx.fill();
        }

        /* colour band hugging the rim, the way the app edges its panels */
        ctx.beginPath();
        ctx.arc(0, 0, rOut - 3.5, a0 + 0.004, a1 - 0.004);
        ctx.strokeStyle = on ? "#f3e2b4" : hexA(col, 0.95);
        ctx.lineWidth = 6;
        ctx.stroke();

        /* hairline divider */
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
        ctx.strokeStyle = "rgba(201,162,75,0.34)";
        ctx.lineWidth = 1;
        ctx.stroke();

        /* label, fitted to the room it has */
        ctx.save();
        ctx.rotate(mid);
        const flip = mid > Math.PI / 2 && mid < Math.PI * 1.5;
        ctx.textBaseline = "middle";
        const maxW = rTextOuter - rIn - 4;
        const { label, size } = fitLabel(ctx, items[i].short, maxW, chord * 0.62);
        ctx.font = `600 ${size}px 'Chakra Petch', 'Segoe UI', system-ui, sans-serif`;
        if (flip) { ctx.rotate(Math.PI); ctx.textAlign = "left"; ctx.translate(-rTextOuter, 0); }
        else { ctx.textAlign = "right"; ctx.translate(rTextOuter, 0); }
        ctx.globalAlpha = on ? 1 : 1 - 0.78 * S.current.blur;
        ctx.fillStyle = on ? "#fff8e6" : "rgba(234,229,214,0.94)";
        ctx.shadowColor = "rgba(0,0,0,0.85)";
        ctx.shadowBlur = 3;
        ctx.fillText(label, 0, 0);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      ctx.restore();

      ctx.beginPath(); ctx.arc(c, c, rOut, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(201,162,75,0.30)"; ctx.lineWidth = 1; ctx.stroke();
    }

    /* --- Mecatol at the hub, echoing the app icon --- */
    const hubG = ctx.createRadialGradient(c, c - rHub * 0.35, rHub * 0.1, c, c, rHub);
    hubG.addColorStop(0, "#16223a");
    hubG.addColorStop(0.72, "#080e1a");
    hubG.addColorStop(1, "#04060d");
    ctx.beginPath(); ctx.arc(c, c, rHub, 0, Math.PI * 2); ctx.fillStyle = hubG; ctx.fill();
    ctx.strokeStyle = "rgba(201,162,75,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();

    const hex = (cx, cy, r) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 180) * (90 + k * 60);
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
    };
    /* While it spins the hub flickers through the factions passing under the
       needle, slot-machine style, and keeps the winner's icon once it stops.
       At rest it is Mecatol Rex. */
    const hubF = S.current.hub ? items.find((f) => f.id === S.current.hub) : null;
    const hubImg = hubF ? iconImage(hubF.id, () => draw()) : null;
    if (hubImg) {
      const glow = ctx.createRadialGradient(c, c, 0, c, c, rHub);
      glow.addColorStop(0, hexA(hubF.c || "#3a4a5a", 0.95));
      glow.addColorStop(1, "rgba(4,6,13,0)");
      ctx.beginPath(); ctx.arc(c, c, rHub - 1.5, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill();
      const sz = rHub * 1.28;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 8;
      ctx.drawImage(hubImg, c - sz / 2, c - sz / 2, sz, sz);
      ctx.restore();
    } else if (iconImage("mark", () => draw())) {
      const sz = rHub * 1.72;
      ctx.drawImage(iconImage("mark"), c - sz / 2, c - sz / 2, sz, sz);
    } else {
      hex(c, c, rHub * 0.52);
      const gold = ctx.createLinearGradient(0, c - rHub, 0, c + rHub);
      gold.addColorStop(0, "#f6e6bd");
      gold.addColorStop(0.55, "#c9a24b");
      gold.addColorStop(1, "#8a6d2e");
      ctx.fillStyle = gold; ctx.fill();
      hex(c, c, rHub * 0.21);
      ctx.fillStyle = "#180f03"; ctx.fill();
    }
  }, [fitLabel]);

  const measure = useCallback(() => {
    const cv = cvRef.current, wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const CS = Math.max(1, rect.width);
    const DPR = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    S.current.CS = CS; S.current.DPR = DPR;
    cv.width = Math.round(CS * DPR); cv.height = Math.round(CS * DPR);
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    draw();
  }, [draw]);

  useEffect(() => {
    measure();
    const on = () => measure();
    window.addEventListener("resize", on);
    /* webfonts land after first paint; redraw so labels are measured
       against the real face rather than the fallback */
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => measure()).catch(() => {});
    }
    return () => window.removeEventListener("resize", on);
  }, [measure]);

  /* Reset the highlight only when the slices themselves change, not every
     time a render hands over a fresh array with the same factions in it. */
  const listSig = list.map((f) => f.id).join("|");
  useEffect(() => { S.current.hi = -1; S.current.hub = null; draw(); }, [listSig, draw]);
  /* decode every icon up front, so the hub never flickers to blank mid-spin */
  useEffect(() => { FACTIONS.forEach((f) => iconImage(f.id)); }, []);

  /* The needle is a sprung pawl: every slice boundary flicks it aside and
     it settles back, like the peg on a prize wheel. */
  const setNeedle = (deg) => {
    const el = needleRef.current;
    if (el && el.style) el.style.transform = `translateX(-50%) rotate(${(-deg).toFixed(2)}deg)`;
  };

  React.useImperativeHandle(ref, () => ({
    spin(targetIndex, done) {
      if (S.current.spinning) return;
      const items = S.current.list;
      const n = items.length;
      if (!n) return;
      S.current.spinning = true;
      S.current.hi = -1;
      const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const TWO = Math.PI * 2;
      const span = TWO / n;
      const mid = targetIndex * span + span / 2;
      const start = S.current.angle;
      const base = -Math.PI / 2 - mid;
      const delta = ((base - start) % TWO + TWO) % TWO;
      const finalR = start + (reduce ? 1 : 5) * TWO + delta;
      /* A short pull back before the throw: anticipation, then the long
         decelerating run that makes the last few slices agonising. */
      const wind = reduce ? 0 : 260;
      const back = reduce ? 0 : 0.11;
      const dur = reduce ? 400 : 4600;
      const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
      const underNeedle = (ang) => Math.floor((((-Math.PI / 2 - ang) % TWO) + TWO) % TWO / span) % n;
      let lastIdx = underNeedle(start);
      let lastAng = start;
      let lastNow = t0;
      const frame = (now) => {
        const el = now - t0;
        let t;
        if (el < wind) {
          t = 0;
          S.current.angle = start - back * easeOut3(el / wind);
        } else {
          t = Math.min(1, (el - wind) / dur);
          S.current.angle = start - back + (finalR - start + back) * ease(t);
        }
        const dt = Math.max(1, now - lastNow);
        const speed = Math.abs(S.current.angle - lastAng) / dt;      // rad per ms
        lastAng = S.current.angle;
        lastNow = now;
        S.current.blur = clamp((speed - 0.002) / 0.012, 0, 1);
        const idx = underNeedle(S.current.angle);
        if (idx !== lastIdx) {
          lastIdx = idx;
          S.current.hub = items[idx] ? items[idx].id : null;
          S.current.kick = Math.min(24, S.current.kick + 10 + 10 * (1 - S.current.blur));
          Sound.tick(1 + 0.25 * (1 - S.current.blur));
        }
        S.current.kick *= 0.8;
        setNeedle(S.current.kick);
        S.current.hi = t >= 1 ? targetIndex : -1;
        draw();
        if (t < 1) requestAnimationFrame(frame);
        else {
          S.current.angle = finalR % TWO;
          S.current.spinning = false;
          S.current.blur = 0;
          S.current.hub = items[targetIndex] ? items[targetIndex].id : null;
          draw();
          /* let the pawl finish settling after the dial has stopped */
          const settle = () => {
            S.current.kick *= 0.78;
            setNeedle(S.current.kick < 0.05 ? 0 : S.current.kick);
            if (S.current.kick >= 0.05) requestAnimationFrame(settle);
          };
          requestAnimationFrame(settle);
          done && done();
        }
      };
      requestAnimationFrame(frame);
    },
  }), [draw]);

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "min(84vw, 440px)", aspectRatio: "1", margin: "4px auto 0" }}>
      <svg
        ref={needleRef}
        viewBox="0 0 40 34"
        style={{
          position: "absolute", top: -9, left: "50%", transform: "translateX(-50%)", zIndex: 5,
          width: 40, height: 34, transformOrigin: "50% 32%",
          filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.65))",
        }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ti4-needle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f6e6bd" />
            <stop offset="55%" stopColor="#c9a24b" />
            <stop offset="100%" stopColor="#8a6d2e" />
          </linearGradient>
        </defs>
        <path d="M20 33 L7 9 A15 15 0 0 1 33 9 Z" fill="url(#ti4-needle)" stroke="#2a2008" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="20" cy="11" r="3.4" fill="#180f03" opacity="0.85" />
      </svg>
      <canvas ref={cvRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </div>
  );
});

/* ============================================================
   FACTION CARDS
   The character art framed as a card: chamfered like the faction sheets
   themselves, edged in gold, with a foil sheen. A finger dragged across
   it tilts the card and moves the light.
   ============================================================ */
const chamfer = (c) =>
  `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`;

/* Seeded, so a re-render never reshuffles particles mid-flight. */
function seeded(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function CardBack({ c }) {
  return (
    <div
      style={{
        position: "absolute", inset: 0, clipPath: chamfer(c),
        background: `linear-gradient(160deg, ${T.amberHi}, ${T.amber} 40%, ${T.amberLo})`,
      }}
    >
      <div
        style={{
          position: "absolute", inset: 3, clipPath: chamfer(c - 1),
          background: "radial-gradient(ellipse at 50% 40%, #1a2846 0%, #0b1222 55%, #05080f 100%)",
          display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute", inset: 0, opacity: 0.5,
            backgroundImage: "repeating-linear-gradient(60deg, rgba(201,162,75,0.07) 0 1px, transparent 1px 18px), repeating-linear-gradient(-60deg, rgba(201,162,75,0.07) 0 1px, transparent 1px 18px)",
          }}
        />
        <svg viewBox="0 0 100 100" style={{ width: "62%", position: "relative" }}>
          <circle cx="50" cy="50" r="46" fill="none" stroke={T.amber} strokeOpacity="0.5" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={T.amber} strokeOpacity="0.25" strokeWidth="0.6" strokeDasharray="2 3" />
          {MARK && <image href={MARK} x="13" y="13" width="74" height="74" />}
        </svg>
        <div
          style={{
            position: "absolute", bottom: "9%", left: 0, right: 0, textAlign: "center",
            fontFamily: DISPLAY, fontSize: 11, letterSpacing: "0.42em", color: T.amber, opacity: 0.8,
          }}
        >
          TWILIGHT IMPERIUM
        </div>
      </div>
    </div>
  );
}

/* `inPage`: the card sits in a scrolling page, so a vertical drag across it
   still scrolls rather than only tilting it. */
function HoloCard({ id, height = 440, flip = false, enterDelay, tilt = true, inPage = false, style }) {
  const ref = useRef(null);
  const w = Math.round(height * ART_RATIO);
  const c = Math.max(8, Math.round(height * 0.034));
  const move = (e) => {
    const el = ref.current;
    if (!tilt || !el || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    el.style.transform = `rotateY(${((px - 0.5) * 22).toFixed(2)}deg) rotateX(${((0.5 - py) * 18).toFixed(2)}deg)`;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--glare", "1");
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    el.style.setProperty("--glare", "0");
  };
  return (
    <div
      className="ti4-card-enter"
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerUp={leave}
      onPointerCancel={leave}
      style={{ width: w, height, position: "relative", flex: "none", touchAction: inPage ? "pan-y" : "none", perspective: 1400, "--d": enterDelay, ...style }}
    >
      <div ref={ref} className="ti4-card-tilt" style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", WebkitTransformStyle: "preserve-3d", perspective: 1400 }}>
        <div className={flip ? "ti4-card-flip" : "ti4-sway"} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", WebkitTransformStyle: "preserve-3d" }}>
          <div className="ti4-face">
            <div style={{ position: "absolute", inset: 0, clipPath: chamfer(c), background: `linear-gradient(160deg, ${T.amberHi}, ${T.amber} 38%, ${T.amberLo} 70%, ${T.amber})` }}>
              <div style={{ position: "absolute", inset: 3, clipPath: chamfer(c - 1), overflow: "hidden", background: "#05080f" }}>
                <FactionArt id={id} style={{ position: "absolute", inset: 0 }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,6,13,0) 58%, rgba(4,6,13,0.55) 100%)" }} />
                <div className="ti4-foil" style={{ position: "absolute", inset: 0, "--foil": flip ? undefined : "200ms" }} />
                <div
                  style={{
                    position: "absolute", inset: 0, mixBlendMode: "soft-light", transition: "opacity 400ms",
                    opacity: "var(--glare, 0)",
                    background: "radial-gradient(circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.75), rgba(255,255,255,0) 46%)",
                  }}
                />
              </div>
            </div>
          </div>
          {flip && (
            <div className="ti4-face ti4-face-back">
              <CardBack c={c} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* A small framed portrait with the faction icon, for ledgers and hands. */
function FactionTile({ id, width = 64, label, dim, glow, children, style }) {
  const h = Math.round(width / ART_RATIO);
  const c = Math.max(4, Math.round(width * 0.09));
  const f = factionOf(id);
  return (
    <div style={{ position: "relative", width, flex: "none", ...style }}>
      <div
        style={{
          position: "relative", width, height: h, clipPath: chamfer(c),
          background: glow ? `linear-gradient(160deg, ${T.amberHi}, ${T.amber} 45%, ${T.amberLo})` : "linear-gradient(160deg, rgba(201,162,75,0.55), rgba(201,162,75,0.18))",
          transition: "background 300ms",
        }}
      >
        <div style={{ position: "absolute", inset: glow ? 2 : 1, clipPath: chamfer(c - 1), overflow: "hidden" }}>
          <FactionArt id={id} dim={dim} style={{ position: "absolute", inset: 0, transition: "filter 360ms" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,6,13,0) 50%, rgba(4,6,13,0.85) 100%)" }} />
        </div>
        <div style={{ position: "absolute", left: "50%", bottom: Math.round(width * 0.05), transform: "translateX(-50%)" }}>
          <Sigil id={id} size={Math.round(width * 0.36)} />
        </div>
        {children}
      </div>
      {label !== false && (
        <div
          style={{
            fontFamily: BODY, fontSize: width >= 90 ? 12 : 10.5, fontWeight: 600, letterSpacing: "0.04em",
            color: dim ? T.faint : T.ice, textAlign: "center", marginTop: 6,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}
        >
          {label || (f && f.short)}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   THE DRAFT REVEAL
   The dial lands, the room dims to the faction's colour, a card rises
   face down, flips, and the faction's own icon stamps onto it. Tap
   anywhere but the button to skip to the end.
   ============================================================ */
function DraftReveal({ faction, player, round, rounds, last, onContinue }) {
  const [skip, setSkip] = useState(false);
  const house = faction.c || "#2a3a52";
  const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 820;
  const vw = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 1180;
  const height = Math.round(clamp(Math.min(vh * 0.5, (vw - 40) / ART_RATIO * 0.8), 240, 520));
  const sparks = useMemo(() => {
    const rnd = seeded(faction.id + player.id);
    return Array.from({ length: 34 }, (_, i) => ({
      a: `${(i / 34) * 360 + rnd() * 10}deg`,
      r: `${Math.round(height * (0.55 + rnd() * 0.75))}px`,
      s: `${(3 + rnd() * 6).toFixed(1)}px`,
      t: `${Math.round(900 + rnd() * 700)}ms`,
      d: `${Math.round(rnd() * 120)}ms`,
      c: i % 3 === 0 ? T.amberHi : i % 3 === 1 ? "#fff6dc" : house,
    }));
  }, [faction.id, player.id, height, house]);

  /* the chord lands with the flip, or at once if the reveal is skipped */
  const chord = useRef(false);
  const playChord = () => { if (!chord.current) { chord.current = true; Sound.reveal(); } };
  useEffect(() => {
    Sound.whoosh();
    const t = setTimeout(playChord, 1180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (skip) playChord(); }, [skip]);

  const pc = colorOf(player.colorId).hex;
  return (
    <div
      className={skip ? "ti4-skip" : undefined}
      onClick={() => setSkip(true)}
      style={{
        position: "fixed", inset: 0, zIndex: 50, overflow: "hidden",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        padding: "calc(env(safe-area-inset-top, 0px) + 16px) 20px calc(env(safe-area-inset-bottom, 0px) + 16px)",
      }}
    >
      <div
        className="ti4-reveal-veil"
        style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(ellipse 70% 60% at 50% 40%, ${hexA(house, 0.62)} 0%, rgba(4,6,13,0.9) 58%, rgba(4,6,13,0.97) 100%)`,
        }}
      />
      <div
        className="ti4-rays"
        style={{
          position: "absolute", left: "50%", top: "40%", width: "100vmax", height: "100vmax", marginLeft: "-50vmax", marginTop: "-50vmax",
          background: `repeating-conic-gradient(from 0deg, ${hexA("#e9d191", 0.07)} 0deg 1.2deg, rgba(0,0,0,0) 1.2deg 7.5deg)`,
        }}
      />

      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
        {/* light behind the card, and the flare as it turns over */}
        <div style={{ position: "absolute", left: "50%", top: height / 2, width: height * 1.5, height: height * 1.5, marginLeft: -height * 0.75, marginTop: -height * 0.75, borderRadius: "50%", background: `radial-gradient(circle, ${hexA(house, 0.75)} 0%, ${hexA(house, 0.25)} 35%, rgba(0,0,0,0) 68%)`, pointerEvents: "none" }} className="ti4-reveal-veil" />
        <div className="ti4-flash" style={{ position: "absolute", left: "50%", top: height / 2, width: height * 1.1, height: height * 1.1, marginLeft: -height * 0.55, marginTop: -height * 0.55, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,250,230,0.95) 0%, rgba(255,240,200,0.35) 30%, rgba(255,255,255,0) 65%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", left: "50%", top: height / 2, width: 0, height: 0, pointerEvents: "none" }}>
          {sparks.map((p, i) => (
            <span key={i} className="ti4-spark" style={{ "--a": p.a, "--r": p.r, "--s": p.s, "--t": p.t, "--d": p.d, background: p.c, boxShadow: `0 0 8px ${p.c}` }} />
          ))}
        </div>

        <div onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
          <HoloCard id={faction.id} height={height} flip />
          <div style={{ position: "absolute", left: "50%", bottom: -36, width: 76, height: 76, marginLeft: -38 }}>
            <div className="ti4-stamp-ring ti4-shock" style={{ borderColor: T.amberHi }} />
            <div className="ti4-stamp">
              <Crest factionId={faction.id} color={pc} size={76} state="active" />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 50, textAlign: "center", maxWidth: "min(92vw, 640px)" }}>
          <div className="ti4-late" style={{ "--d": "1450ms" }}>
            <Eyebrow style={{ color: T.amber, letterSpacing: "0.42em" }}>Drafted</Eyebrow>
          </div>
          <div className="ti4-name-in">
            <GoldTitle size={vw < 600 ? 24 : 32} style={{ marginTop: 8, lineHeight: 1.15 }}>{faction.name}</GoldTitle>
          </div>
          <div
            className="ti4-late"
            style={{
              "--d": "1640ms", display: "inline-flex", alignItems: "center", gap: 9, marginTop: 12,
              padding: "6px 14px 6px 10px", borderRadius: 99, border: `1px solid ${hexA(pc, 0.55)}`, background: "rgba(4,6,13,0.6)",
              fontFamily: BODY, fontSize: 11.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.ice,
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 99, background: pc, boxShadow: `0 0 10px ${pc}` }} />
            {player.name}
            <span style={{ color: T.faint }}>· {round} of {rounds}</span>
          </div>
        </div>

        <div className="ti4-late" style={{ "--d": "1820ms", marginTop: 22 }} onClick={(e) => e.stopPropagation()}>
          <Btn tone="solid" size="lg" onClick={onContinue} style={{ minWidth: 260, borderRadius: 40 }}>
            {last ? "Reveal results" : "Continue"}
          </Btn>
        </div>
      </div>
    </div>
  );
}

function Draft({ onExit, onUseFactions }) {
  const { w: vw, h: vh } = useViewport();
  const narrow = vw < NARROW;
  const [phase, setPhase] = useState("setup");
  const [exp, setExp] = useState({ base: true, pok: true, codex: true, te: false });
  const [count, setCount] = useState(4);
  const [drafts, setDrafts] = useState(3);
  const [seats, setSeats] = useState(() => Array.from({ length: 8 }, () => ({ id: uid(), name: "", bans: {} })));
  const [openBans, setOpenBans] = useState(null);
  const [engine, setEngine] = useState(null);
  const [choices, setChoices] = useState({});
  const [landed, setLanded] = useState(null);
  const [leaving, setLeaving] = useState(null);
  const [turning, setTurning] = useState(false);
  const wheelRef = useRef(null);

  /* The draft lives only in this screen and has no undo, so walking out of
     one with picks already made asks first. */
  const started = !!engine && (engine.ti > 0 || !!landed);
  const restartDraft = () => transition(() => { setLeaving(null); setTurning(false); setPhase("setup"); setEngine(null); setLanded(null); }, "back");
  const leaveDraft = () => { setLeaving(null); onExit(); };

  /* the queue running dry is what ends the draft */
  useEffect(() => {
    if (phase === "spin" && engine && engine.ti >= engine.queue.length) setPhase("results");
  }, [phase, engine]);

  const pool = useMemo(() => FACTIONS.filter((f) => exp[f.exp]), [exp]);
  const active = seats.slice(0, count);
  const nameOf = (i) => active[i].name.trim() || `Player ${i + 1}`;
  const eligibleFull = (i) => pool.filter((f) => !active[i].bans[f.id]);

  const problems = useMemo(() => {
    const errs = [], warns = [];
    active.forEach((s, i) => {
      if (eligibleFull(i).length === 0) errs.push(`${nameOf(i)} has banned every faction in the pool.`);
    });
    const need = count * drafts;
    if (need > pool.length) warns.push(`The pool holds ${pool.length} factions but ${count} x ${drafts} needs ${need}. Some players will end with fewer.`);
    const limited = active.map((s, i) => (eligibleFull(i).length < drafts ? nameOf(i) : null)).filter(Boolean);
    if (limited.length && need <= pool.length) warns.push(`Bans may leave ${limited.join(", ")} short if their options get taken first.`);
    return { errs, warns };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, pool, count, drafts]);

  const begin = () => {
    const players = active.map((s, i) => ({
      id: s.id, name: nameOf(i), colorId: COLORS[i % COLORS.length].id,
      bans: { ...s.bans }, picks: [], capped: false,
    }));
    const queue = [];
    for (let r = 0; r < drafts; r++) for (let i = 0; i < players.length; i++) queue.push(i);
    jump();
    transition(() => {
      setEngine({ pool: pool.slice(), players, queue, ti: 0, rounds: drafts });
      setLanded(null);
      setChoices({});
      setPhase("spin");
    }, "forward");
  };

  /* Each stage keys its scroll container: unkeyed, React reuses the node and
     the next stage opens scrolled halfway down. */

  /* ---------- setup ---------- */
  if (phase === "setup") {
    const ready = problems.errs.length === 0;
    return (
      <div key="setup" className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "28px 18px 48px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <div style={{ display: "flex", marginBottom: 20 }}>
            <Btn tone="ghost" size="sm" onClick={onExit}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
          </div>
          <Masthead eyebrow="Twilight Imperium" title="FACTION DRAFT" sub="Spin the dial · claim the galaxy" size={38} />

          <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0, 1fr)" : "1fr 1.15fr", gap: 16, marginTop: 30 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Panel className="ti4-in" style={{ "--d": "160ms" }}>
                <Eyebrow style={{ marginBottom: 16 }}>I · Expansions</Eyebrow>
                {EXPANSIONS.map((e) => (
                  <div key={e.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 2px", borderBottom: `1px solid ${T.edge}` }}>
                    <div>
                      <div style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice }}>{e.name}</div>
                      <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: T.faint }}>{e.tag}</div>
                    </div>
                    <Toggle
                      label=""
                      value={!!exp[e.key]}
                      onChange={(v) => { if (!e.locked) setExp((x) => ({ ...x, [e.key]: v })); }}
                    />
                  </div>
                ))}
                <div style={{ marginTop: 16, textAlign: "center", fontFamily: BODY, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: T.dim }}>
                  <span key={pool.length} className="ti4-num-pop" style={{ fontFamily: DISPLAY, fontSize: 16, color: T.amber }}>{pool.length}</span> factions in the pool
                </div>
              </Panel>

              <Panel className="ti4-in" style={{ "--d": "240ms" }}>
                <Eyebrow style={{ marginBottom: 16 }}>II · Table</Eyebrow>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
                  <div>
                    <div style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice }}>Players</div>
                    <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: T.faint }}>at the table</div>
                  </div>
                  <Stepper value={count} min={2} max={8} onChange={setCount} />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <div style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice }}>Drafts each</div>
                    <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: T.faint }}>spins per player</div>
                  </div>
                  <Stepper value={drafts} min={1} max={8} onChange={setDrafts} />
                </div>
                <p style={{ fontFamily: BODY, fontSize: 12, color: T.dim, lineHeight: 1.55, marginTop: 16 }}>
                  Each player spins this many times and ends holding that many factions to choose between. Nothing already drafted can come up again.
                </p>
              </Panel>
            </div>

            <Panel className="ti4-in" style={{ "--d": "320ms" }}>
              <Eyebrow style={{ marginBottom: 6 }}>III · Commanders and bans</Eyebrow>
              <p style={{ fontFamily: BODY, fontSize: 12, color: T.dim, marginBottom: 16 }}>
                Name each player and, if you like, ban factions they cannot be dealt.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {active.map((s, i) => {
                  const banCount = Object.keys(s.bans).length;
                  const open = openBans === i;
                  return (
                    <div key={s.id} style={{ border: `1px solid ${open ? T.edgeUp : T.edge}`, borderRadius: 11, background: "rgba(0,0,0,0.24)", overflow: "hidden" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "11px 12px" }}>
                        <span style={{ width: 12, height: 12, borderRadius: 99, flex: "none", background: COLORS[i % COLORS.length].hex, boxShadow: `0 0 10px ${COLORS[i % COLORS.length].hex}` }} />
                        <input
                          value={s.name}
                          maxLength={18}
                          placeholder={`Player ${i + 1}`}
                          onChange={(e) => setSeats((ss) => ss.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                          style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: T.ice, fontSize: 14.5, minWidth: 0 }}
                        />
                        <button
                          onClick={() => setOpenBans(open ? null : i)}
                          style={{
                            display: "flex", alignItems: "center", gap: 7, padding: "0 12px", minHeight: 44, borderRadius: 8,
                            border: `1px solid ${banCount ? "rgba(217,122,106,0.4)" : T.edge}`,
                            color: banCount ? T.danger : T.dim,
                            fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase",
                          }}
                        >
                          Bans{banCount ? ` ${banCount}` : ""} <Icon name="chevronDown" size={11} width={7} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                        </button>
                      </div>
                      {open && (
                        <div className="ti4-in" style={{ padding: "0 12px 14px", "--d": "0ms" }}>
                          {EXPANSIONS.filter((e) => exp[e.key]).map((e) => (
                            <div key={e.key}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0 8px" }}>
                                <Eyebrow>{e.name}</Eyebrow>
                                <div style={{ flex: 1, height: 1, background: T.edge }} />
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                {pool.filter((f) => f.exp === e.key).map((f) => {
                                  const on = !!s.bans[f.id];
                                  return (
                                    <button
                                      key={f.id}
                                      onClick={() => setSeats((ss) => ss.map((x, j) => {
                                        if (j !== i) return x;
                                        const bans = { ...x.bans };
                                        if (bans[f.id]) delete bans[f.id]; else bans[f.id] = 1;
                                        return { ...x, bans };
                                      }))}
                                      style={{
                                        display: "flex", alignItems: "center", gap: 6,
                                        fontFamily: BODY, fontSize: 12.5, padding: "0 14px 0 9px", minHeight: 44, borderRadius: 22,
                                        border: `1px solid ${on ? "rgba(217,122,106,0.5)" : T.edge}`,
                                        background: on ? "rgba(217,122,106,0.14)" : "rgba(255,255,255,0.02)",
                                        color: on ? "#e7a99b" : T.dim,
                                        textDecoration: on ? "line-through" : "none",
                                      }}
                                    >
                                      <Sigil id={f.id} size={18} color={on ? T.faint : undefined} />
                                      {f.short}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>

          <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            {problems.errs.map((m, i) => (
              <div key={`e${i}`} style={{ display: "flex", gap: 10, padding: "11px 14px", borderRadius: 10, fontFamily: BODY, fontSize: 12.5, lineHeight: 1.5, background: "rgba(217,122,106,0.1)", border: "1px solid rgba(217,122,106,0.4)", color: "#eaa393" }}>
                <Icon name="alert" size={15} width={5} style={{ marginTop: 2 }} /><span>{m}</span>
              </div>
            ))}
            {problems.warns.map((m, i) => (
              <div key={`w${i}`} style={{ display: "flex", gap: 10, padding: "11px 14px", borderRadius: 10, fontFamily: BODY, fontSize: 12.5, lineHeight: 1.5, background: "rgba(216,180,90,0.08)", border: "1px solid rgba(216,180,90,0.28)", color: "#e6cf94" }}>
                <Icon name="warn" size={15} width={5} style={{ marginTop: 2 }} /><span>{m}</span>
              </div>
            ))}
          </div>

          <Btn tone="solid" size="lg" full disabled={!ready} onClick={begin} style={{ marginTop: 20, fontFamily: DISPLAY, fontSize: 16, padding: 18 }}>
            Begin draft
          </Btn>
        </div>
      </div>
    );
  }

  /* ---------- spinning ---------- */
  if (phase === "spin" && engine) {
    const done = engine.ti >= engine.queue.length;
    if (done) return null;
    const pi = engine.queue[engine.ti];
    const player = engine.players[pi];
    const round = Math.floor(engine.ti / engine.players.length) + 1;
    const eligible = engine.pool.filter((f) => !player.bans[f.id]);
    const last = engine.ti >= engine.queue.length - 1;

    /* The dial stays exactly as it landed, needle on the result, until
       Continue is pressed. Removing the faction on landing redrew the dial
       one slice short under a stationary needle, so it appeared to point
       at a different faction than the one just drafted. */
    const doSpin = () => {
      if (!eligible.length || landed) return;
      if (turning || !wheelRef.current) return;
      Sound.unlock();
      const target = Math.floor(Math.random() * eligible.length);
      setTurning(true);
      wheelRef.current.spin(target, () => {
        setTurning(false);
        setLanded({ faction: eligible[target], player, playerIndex: pi });
      });
    };

    /* Continue is where the pick is actually committed: into the player's
       hand and out of the pool, then on to the next spin. */
    const advance = () => {
      const pick = landed;
      const finishing = engine.ti + 1 >= engine.queue.length;
      transition(() => {
        setLanded(null);
        setEngine((e) => {
          let { players, pool } = e;
          if (pick) {
            players = players.map((p, i) => (i === pick.playerIndex ? { ...p, picks: [...p.picks, pick.faction] } : p));
            pool = pool.filter((f) => f.id !== pick.faction.id);
          }
          return { ...e, players, pool, ti: e.ti + 1 };
        });
        if (finishing) setPhase("results");
      }, finishing ? "forward" : "fade");
    };

    return (
      <div key="dial" className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "18px 18px 40px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Btn tone="ghost" size="sm" onClick={() => (started ? setLeaving("menu") : onExit())}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
            <div style={{ flex: 1 }} />
            <SoundToggle />
            <Btn tone="ghost" size="sm" onClick={() => (started ? setLeaving("restart") : restartDraft())}>Restart draft</Btn>
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
            {[
              { k: "Round", v: `${round} / ${engine.rounds}`, key: `r${round}` },
              { k: "Spinning for", v: player.name, dot: colorOf(player.colorId).hex, key: `p${engine.ti}` },
              { k: "Pool left", v: engine.pool.length, key: `n${engine.pool.length}` },
            ].map((s, i) => (
              <Panel key={s.k} pad={12} style={{ flex: 1, textAlign: "center" }}>
                <Eyebrow>{s.k}</Eyebrow>
                <div key={s.key} className={i === 1 ? "ti4-in-left" : "ti4-num-pop"} style={{ fontFamily: DISPLAY, fontSize: 18, color: T.ice, marginTop: 6, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 24 }}>
                  {s.dot && <span style={{ width: 11, height: 11, borderRadius: 99, background: s.dot, boxShadow: `0 0 10px ${s.dot}` }} />}
                  {s.v}
                </div>
              </Panel>
            ))}
          </div>

          {/* The result reads above the dial rather than across it: a long
              name like The Barony of Letnev has nowhere to sit in the hub
              without covering the slices. Fixed height, so nothing jumps
              when the dial stops. */}
          <div
            style={{
              minHeight: 74, display: "flex", alignItems: "center", justifyContent: "center",
              padding: "10px 16px", marginBottom: 6, borderRadius: 13,
              border: `1px solid ${landed ? T.edgeUp : T.edge}`,
              background: landed
                ? "linear-gradient(180deg, rgba(201,162,75,0.16), rgba(201,162,75,0.05))"
                : "rgba(0,0,0,0.26)",
              transition: "background 260ms, border-color 260ms",
            }}
          >
            <div
              key={landed ? landed.faction.id : `r${round}-${engine.ti}`}
              className="ti4-pop"
              style={{ display: "flex", alignItems: "center", gap: 14, textAlign: "left", minWidth: 0 }}
            >
              {landed ? (
                <>
                  <Crest factionId={landed.faction.id} color={colorOf(player.colorId).hex} size={42} state="active" />
                  <div style={{ minWidth: 0 }}>
                    <Eyebrow style={{ color: T.amber, letterSpacing: "0.3em" }}>Drafted</Eyebrow>
                    <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18, color: T.amberHi, lineHeight: 1.2, marginTop: 3 }}>
                      {landed.faction.name}
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center" }}>
                  <Eyebrow style={{ color: T.amber, letterSpacing: "0.3em" }}>Round {round} of {engine.rounds}</Eyebrow>
                  <div style={{ fontFamily: DISPLAY, fontSize: 20, fontWeight: 600, color: T.ice, marginTop: 6 }}>
                    {player.name} spins
                  </div>
                </div>
              )}
            </div>
          </div>

          <Wheel ref={wheelRef} list={eligible} />

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginTop: 14, minHeight: 60 }}>
            {eligible.length === 0 ? (
              <>
                <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.warn, textAlign: "center", maxWidth: 340 }}>
                  No eligible factions remain for {player.name}. Their draft is capped.
                </div>
                <Btn tone="solid" size="lg" onClick={advance} style={{ minWidth: 240, borderRadius: 40 }}>Continue</Btn>
              </>
            ) : landed ? null : turning ? (
              <div className="ti4-in-fade" style={{ height: 52, display: "flex", alignItems: "center", fontFamily: BODY, fontSize: 12, letterSpacing: "0.32em", textTransform: "uppercase", color: T.amberHi }}>
                The dial is turning
              </div>
            ) : (
              <Btn
                key={`spin-${engine.ti}`}
                tone="solid"
                size="lg"
                onClick={doSpin}
                className="ti4-in-scale"
                style={{ minWidth: 260 }}
              >
                Spin for {firstName(player.name)}
              </Btn>
            )}
          </div>

          <Rule label="Ledger" style={{ marginTop: 30 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
            {engine.players.map((p, i) => {
              const pc = colorOf(p.colorId).hex;
              const now = i === pi && !landed;
              return (
                <Panel
                  key={p.id}
                  pad={12}
                  lift={i === pi}
                  style={{
                    borderColor: i === pi ? T.amber : T.edge,
                    boxShadow: i === pi ? `0 0 0 1px ${hexA(T.amber, 0.4)}, 0 18px 44px rgba(0,0,0,0.45)` : undefined,
                    transition: "border-color 300ms, box-shadow 400ms",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: pc, boxShadow: `0 0 8px ${pc}` }} />
                    <span style={{ fontFamily: DISPLAY, fontSize: 13.5, color: T.ice, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                    {now && <span className="ti4-in-fade" style={{ fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.amberHi }}>Up</span>}
                    <span style={{ fontFamily: MONO, fontSize: 10, color: T.faint }}>{p.picks.length}/{engine.rounds}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                    {Array.from({ length: engine.rounds }).map((_, k) => {
                      const f = p.picks[k];
                      return f ? (
                        <div key={f.id} className="ti4-deal">
                          <FactionTile id={f.id} width={50} />
                        </div>
                      ) : (
                        <div key={`e${k}`} style={{ width: 50, flex: "none" }}>
                          <div
                            style={{
                              width: 50, height: Math.round(50 / ART_RATIO), clipPath: chamfer(5),
                              background: "rgba(201,162,75,0.10)", display: "flex", alignItems: "center", justifyContent: "center",
                            }}
                          >
                            <Icon name="diamondOpen" size={12} width={6} color={T.faint} />
                          </div>
                          <div style={{ fontFamily: BODY, fontSize: 10.5, color: T.faint, textAlign: "center", marginTop: 6 }}>—</div>
                        </div>
                      );
                    })}
                  </div>
                </Panel>
              );
            })}
          </div>
        </div>

        <Modal open={!!leaving} onClose={() => setLeaving(null)} title={leaving === "restart" ? "Restart the draft?" : "Leave the draft?"} width={480}>
          <div style={{ fontFamily: BODY, fontSize: 14, color: T.dim, lineHeight: 1.6, marginBottom: 20 }}>
            {engine.ti} pick{engine.ti === 1 ? " has" : "s have"} been made. The draft is not saved anywhere, so they will be lost.
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <Btn tone="ghost" onClick={() => setLeaving(null)}>Keep drafting</Btn>
            <Btn tone="danger" onClick={leaving === "restart" ? restartDraft : leaveDraft}>{leaving === "restart" ? "Restart draft" : "Leave draft"}</Btn>
          </div>
        </Modal>

        {landed && (
          <DraftReveal
            key={`${landed.faction.id}-${engine.ti}`}
            faction={landed.faction}
            player={landed.player}
            round={round}
            rounds={engine.rounds}
            last={last}
            onContinue={advance}
          />
        )}
      </div>
    );
  }

  /* ---------- results ---------- */
  if (phase === "results" && engine) {
    const allChosen = engine.players.every((p, i) => choices[i] || p.picks.length === 0);
    const handOff = () => {
      onUseFactions(
        engine.players
          .map((p, i) => ({ name: p.name, factionId: choices[i], colorId: p.colorId }))
          .filter((p) => p.factionId)
      );
    };
    const n = engine.players.length;
    const handCols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4;
    /* Cards as large as the hand has room for, without pushing the table
       off the bottom of the screen. */
    const cols = Math.max(1, Math.min(handCols, Math.floor((Math.min(1080, vw - 36) + 14) / 314)));
    const inner = (Math.min(1080, vw - 36) - (cols - 1) * 14) / cols - 38;
    const held = Math.max(1, ...engine.players.map((p) => p.picks.length));
    const perRow = Math.min(held, Math.max(2, Math.floor((inner + 12) / 96)));
    const byHeight = ((vh - 330) / Math.ceil(n / cols) - 100) * ART_RATIO;
    const tile = Math.floor(clamp(Math.min((inner - (perRow - 1) * 12) / perRow, narrow ? 200 : Math.max(84, byHeight)), 78, 190));
    const choose = (i, id) => {
      const on = choices[i] === id;
      if (!on) Sound.lock();
      setChoices((c) => ({ ...c, [i]: on ? undefined : id }));
    };
    return (
      <div key="hands" className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "28px 18px 48px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
          <Masthead eyebrow="The dial has spoken" title="YOUR HANDS" sub="Tap one faction each to lock it in" size={34} />

          {/* Balanced rows: four hands sit two by two, never three and one. */}
          <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(max(300px, calc((100% - ${(handCols - 1) * 14}px) / ${handCols})), 1fr))`, gap: 14, marginTop: 30 }}>
            {engine.players.map((p, i) => {
              const pc = colorOf(p.colorId).hex;
              const chosen = choices[i];
              return (
                <Panel
                  key={p.id}
                  pad={0}
                  className="ti4-in"
                  style={{
                    overflow: "hidden", "--d": `${120 + i * 90}ms`,
                    borderColor: chosen ? hexA(T.amber, 0.6) : T.edge,
                    transition: "border-color 360ms",
                  }}
                >
                  <div style={{ height: 4, background: pc, boxShadow: `0 0 16px ${pc}` }} />
                  <div style={{ padding: "16px 18px 18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
                      <span style={{ width: 12, height: 12, borderRadius: 99, background: pc, boxShadow: `0 0 10px ${pc}`, flex: "none" }} />
                      <span style={{ fontFamily: DISPLAY, fontSize: 18, fontWeight: 700, color: T.ice, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
                      <span key={chosen || "open"} className="ti4-in-fade" style={{ fontFamily: BODY, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: chosen ? T.amberHi : T.faint, whiteSpace: "nowrap" }}>
                        {chosen ? `Locked in: ${factionOf(chosen).short}` : `Choose one of ${p.picks.length}`}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
                      {p.picks.map((f, k) => {
                        const on = chosen === f.id;
                        const off = chosen && !on;
                        return (
                          <div key={f.id} className="ti4-deal" style={{ "--d": `${260 + (i * p.picks.length + k) * 70}ms` }}>
                            <button
                              data-pick={f.id}
                              aria-pressed={on}
                              aria-label={`${f.short} for ${p.name}`}
                              onClick={() => choose(i, f.id)}
                              className="ti4-pick"
                              style={{
                                display: "block", padding: 0, textAlign: "left",
                                transform: on ? "translateY(-8px) scale(1.05)" : "none",
                                opacity: off ? 0.62 : 1,
                                filter: on ? `drop-shadow(0 12px 22px ${hexA(T.amber, 0.45)})` : "none",
                              }}
                            >
                              <FactionTile id={f.id} width={tile} dim={off} glow={on}>
                                {on && (
                                  <div
                                    className="ti4-locked-stamp"
                                    style={{
                                      position: "absolute", left: "50%", top: "42%", padding: "4px 9px", borderRadius: 4,
                                      border: `2px solid ${T.amberHi}`, background: "rgba(4,6,13,0.72)",
                                      fontFamily: BODY, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.amberHi,
                                      whiteSpace: "nowrap", boxShadow: "0 0 18px rgba(233,209,145,0.5)",
                                    }}
                                  >
                                    LOCKED
                                  </div>
                                )}
                              </FactionTile>
                            </button>
                          </div>
                        );
                      })}
                      {p.picks.length === 0 && (
                        <div style={{ fontFamily: BODY, fontSize: 12, color: T.warn }}>Bans left nothing to deal.</div>
                      )}
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 34 }}>
            <Btn tone="ghost" onClick={onExit}>Back to menu</Btn>
            <Btn onClick={() => transition(() => { setPhase("setup"); setEngine(null); }, "back")}>Draft again</Btn>
            <Btn
              tone="solid"
              size="lg"
              disabled={!allChosen}
              onClick={handOff}
              className={allChosen ? "ti4-breathe-soft" : undefined}
            >
              Start game with these
            </Btn>
          </div>
          {!allChosen && (
            <div style={{ textAlign: "center", marginTop: 12, fontFamily: BODY, fontSize: 12, color: T.faint }}>
              Every commander needs to lock one in first.
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
/* ============================================================
   GAME SETUP
   ============================================================ */
function Setup({ onStart, onExit, prefill }) {
  const { w: vw } = useViewport();
  const [count, setCount] = useState(prefill && prefill.length >= 3 ? Math.min(8, prefill.length) : 4);
  const [pok, setPok] = useState(true);
  const [vpLimit, setVpLimit] = useState(10);
  const [turnTimers, setTurnTimers] = useState(true);
  const [apAlertSeconds, setApAlert] = useState(180);
  const [seats, setSeats] = useState(() =>
    Array.from({ length: 8 }, (_, i) => ({
      id: uid(),
      factionId: prefill && prefill[i] ? prefill[i].factionId : null,
      colorId: prefill && prefill[i] ? prefill[i].colorId : null,
      name: prefill && prefill[i] ? prefill[i].name : "",
    }))
  );
  const [speakerSeat, setSpeakerSeat] = useState(0);
  const [pickerFor, setPickerFor] = useState(null);

  const active = seats.slice(0, count);
  const pool = FACTIONS.filter((f) => (f.exp === "base" ? true : pok));
  const usedFactions = active.map((s) => s.factionId).filter(Boolean);
  const usedColors = active.map((s) => s.colorId).filter(Boolean);
  const ready = active.every((s) => s.factionId && s.colorId) && speakerSeat < count;

  const setSeat = (i, patch) => setSeats((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const randomise = () => {
    const fs = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
    const cs = [...COLORS].sort(() => Math.random() - 0.5).slice(0, count);
    setSeats((s) => s.map((x, i) => (i < count ? { ...x, factionId: fs[i].id, colorId: cs[i].id } : x)));
    setSpeakerSeat(Math.floor(Math.random() * count));
  };

  const start = () =>
    onStart({
      players: active.map((s) => ({ id: s.id, factionId: s.factionId, colorId: s.colorId, name: s.name.trim() })),
      speakerId: active[speakerSeat].id,
      options: { vpLimit, turnTimers, apAlertSeconds },
    });

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", position: "relative", zIndex: 2 }}>
    <div className="ti4-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "18px 20px 20px" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto", position: "relative" }}>
        <div style={vw < 900 ? { display: "flex", marginBottom: 14 } : { position: "absolute", left: 0, top: 0, zIndex: 1 }}>
          <Btn tone="ghost" size="sm" onClick={onExit}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
        </div>

        <Masthead
          eyebrow="Twilight Imperium IV"
          title="SEAT THE TABLE"
          sub={prefill ? "Carried over from the draft" : "Clockwise, in the order you are actually sitting"}
          size={34}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", margin: "20px 0 14px" }}>
          <Eyebrow>Players</Eyebrow>
          <div style={{ display: "flex", gap: 6 }}>
            {[3, 4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                onClick={() => { setCount(n); if (speakerSeat >= n) setSpeakerSeat(0); }}
                style={{
                  width: 46, height: 44, borderRadius: 8, fontFamily: MONO, fontSize: 15, fontWeight: 600,
                  border: `1px solid ${count === n ? T.amber : T.edge}`,
                  background: count === n ? "rgba(201,162,75,0.14)" : "rgba(0,0,0,0.3)",
                  color: count === n ? T.amberHi : T.dim,
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <Btn tone="ghost" size="sm" onClick={randomise}>Randomise</Btn>
        </div>

        {count <= 4 && (
          <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.amberHi, marginBottom: 14 }}>
            {count}-player game: each player takes two strategy cards.
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(255px, 1fr))", gap: 12 }}>
          {active.map((s, i) => {
            const f = factionOf(s.factionId);
            const c = s.colorId ? colorOf(s.colorId).hex : T.faint;
            const isSpeaker = speakerSeat === i;
            return (
              <Panel
                key={s.id}
                pad={15}
                lift={isSpeaker}
                className="ti4-in"
                style={{ "--d": `${120 + i * 60}ms`, position: "relative", overflow: "hidden", isolation: "isolate" }}
              >
                {/* the seat's faction, looking over its shoulder */}
                {f && (
                  <div
                    key={f.id}
                    className="ti4-art-in"
                    aria-hidden="true"
                    style={{
                      position: "absolute", top: 0, right: 0, width: "62%", height: 168, zIndex: -1, pointerEvents: "none",
                      WebkitMaskImage: "linear-gradient(90deg, transparent, #000 75%), linear-gradient(180deg, #000 40%, transparent)",
                      maskImage: "linear-gradient(90deg, transparent, #000 75%), linear-gradient(180deg, #000 40%, transparent)",
                      WebkitMaskComposite: "source-in", maskComposite: "intersect",
                    }}
                  >
                    <FactionArt id={f.id} style={{ position: "absolute", inset: 0, opacity: 0.42 }} aspect={1} />
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <Eyebrow>Seat {i + 1}</Eyebrow>
                  <button
                    onClick={() => setSpeakerSeat(i)}
                    style={{
                      fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700,
                      padding: "0 12px", minHeight: 44, borderRadius: 8,
                      border: `1px solid ${isSpeaker ? T.amber : T.edge}`,
                      color: isSpeaker ? T.amberHi : T.dim,
                      background: isSpeaker ? "rgba(44,36,20,0.86)" : "rgba(4,6,13,0.55)",
                    }}
                  >
                    Speaker
                  </button>
                </div>

                <button onClick={() => setPickerFor(i)} style={{ display: "flex", alignItems: "center", gap: 13, width: "100%", textAlign: "left", padding: "4px 0 13px" }}>
                  <div key={`${s.factionId}-${s.colorId}`} className="ti4-in-scale" style={{ flex: "none" }}>
                    <Crest factionId={s.factionId} color={c} size={46} dim={!s.factionId} />
                  </div>
                  <div style={{ minWidth: 0, textShadow: "0 1px 8px rgba(0,0,0,0.85)" }}>
                    <div style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: f ? T.ice : T.faint }}>
                      {f ? f.short : "Choose faction"}
                    </div>
                    {f && <div style={{ fontFamily: BODY, fontSize: 10.5, color: T.faint }}>{f.name}</div>}
                  </div>
                </button>

                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  {COLORS.map((col) => {
                    const taken = usedColors.includes(col.id) && s.colorId !== col.id;
                    const on = s.colorId === col.id;
                    return (
                      <button
                        key={col.id}
                        disabled={taken}
                        onClick={() => setSeat(i, { colorId: on ? null : col.id })}
                        title={col.name}
                        style={{
                          width: 44, height: 44, padding: 0, borderRadius: 8,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          background: on ? "rgba(255,255,255,0.07)" : "transparent",
                          border: `1px solid ${on ? T.edgeUp : "transparent"}`,
                        }}
                      >
                        <span
                          style={{
                            width: 26, height: 26, borderRadius: 6, background: col.hex,
                            opacity: taken ? 0.15 : on ? 1 : 0.55,
                            border: on ? `2px solid ${T.ice}` : "2px solid transparent",
                            boxShadow: on ? `0 0 12px -2px ${col.hex}` : "none",
                            transition: "opacity 160ms, box-shadow 160ms",
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <input
                  value={s.name}
                  onChange={(e) => setSeat(i, { name: e.target.value })}
                  placeholder="Player name (optional)"
                  style={{
                    marginTop: 13, width: "100%", background: "rgba(0,0,0,0.36)", border: `1px solid ${T.edge}`,
                    borderRadius: 7, padding: "9px 11px", fontSize: 13.5, color: T.ice, outline: "none",
                  }}
                />
              </Panel>
            );
          })}
        </div>

        <Rule label="Options" />
        <div style={{ display: "flex", gap: 26, flexWrap: "wrap", alignItems: "center" }}>
          <Toggle
            label="Prophecy of Kings and beyond"
            value={pok}
            onChange={(v) => {
              setPok(v);
              if (!v) setSeats((ss) => ss.map((x) => (factionOf(x.factionId) && factionOf(x.factionId).exp !== "base" ? { ...x, factionId: null } : x)));
            }}
          />
          <Toggle label="Per-player turn timers" value={turnTimers} onChange={setTurnTimers} />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Eyebrow>Victory points</Eyebrow>
            <div style={{ display: "flex", gap: 6 }}>
              {[10, 12, 14].map((v) => (
                <button
                  key={v}
                  onClick={() => setVpLimit(v)}
                  style={{
                    minWidth: 48, minHeight: 44, borderRadius: 7, fontFamily: MONO, fontSize: 13.5,
                    border: `1px solid ${vpLimit === v ? T.amber : T.edge}`,
                    color: vpLimit === v ? T.amberHi : T.dim,
                    background: vpLimit === v ? "rgba(201,162,75,0.14)" : "transparent",
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Eyebrow>Slow-turn nudge</Eyebrow>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 120, 180, 300].map((v) => (
                <button
                  key={v}
                  onClick={() => setApAlert(v)}
                  style={{
                    minWidth: 46, minHeight: 44, borderRadius: 7, fontFamily: MONO, fontSize: 13,
                    border: `1px solid ${apAlertSeconds === v ? T.amber : T.edge}`,
                    color: apAlertSeconds === v ? T.amberHi : T.dim,
                    background: apAlertSeconds === v ? "rgba(201,162,75,0.14)" : "transparent",
                  }}
                >
                  {v === 0 ? "Off" : `${v / 60}m`}
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>

      {/* the way on stays in view however many seats there are */}
      <div style={{ flex: "none", display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "8px 20px", padding: "12px 20px 14px", borderTop: `1px solid ${T.edge}`, background: "rgba(6,10,19,0.86)" }}>
        {!ready && <span style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim }}>Give every seat a faction and a colour to continue.</span>}
        <Btn tone="solid" size="lg" disabled={!ready} onClick={start} style={{ minWidth: 280, fontFamily: DISPLAY, fontSize: 16 }}>
          Begin round 1
        </Btn>
      </div>

      <Modal open={pickerFor !== null} onClose={() => setPickerFor(null)} title={`Seat ${(pickerFor ?? 0) + 1} — choose faction`} width={900}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))", gap: 14 }}>
          {pool.map((f, k) => {
            const taken = usedFactions.includes(f.id) && seats[pickerFor ?? 0]?.factionId !== f.id;
            const on = seats[pickerFor ?? 0]?.factionId === f.id;
            return (
              <button
                key={f.id}
                disabled={taken}
                aria-label={f.short}
                onClick={() => transition(() => { setSeat(pickerFor, { factionId: f.id }); setPickerFor(null); }, "fade")}
                className="ti4-deal"
                style={{
                  "--d": `${k * 22}ms`, display: "flex", justifyContent: "center", padding: 0,
                  opacity: taken ? 0.25 : 1,
                }}
              >
                <FactionTile id={f.id} width={88} glow={on} dim={taken} />
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

/* ============================================================
   TOP BAR
   ============================================================ */
const PHASE_LABEL = { strategy: "Strategy", action: "Action", status: "Status", agenda: "Agenda" };
/* Actions that change the screen wholesale, and so animate the change. */
const PHASE_ACTIONS = new Set(["BEGIN_ACTION_PHASE", "BEGIN_STATUS_PHASE", "BEGIN_AGENDA_PHASE", "NEXT_ROUND", "END_GAME"]);

function IconBtn({ glyph, onClick, disabled, label, strong, turn }) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={turn ? "ti4-turn" : undefined}
      style={{
        "--turn": turn, width: 44, height: 44, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
        border: `1px solid ${!disabled && strong ? T.edgeUp : T.edge}`,
        background: !disabled && strong ? "rgba(201,162,75,0.12)" : "rgba(0,0,0,0.3)",
        color: disabled ? T.faint : strong ? T.amberHi : T.dim,
        opacity: disabled ? 0.3 : 1, fontSize: 17,
      }}
    >
      {glyph}
    </button>
  );
}

function TopBar({ state, dispatch, clock, onUndo, onRedo, canUndo, canRedo, onMenu, onScores, battle, onToggleBattle }) {
  const paused = !!state.pausedAt;
  const lead = Math.max(...state.players.map((q) => q.vp));
  const narrow = useViewport().w < NARROW;
  const at = Object.keys(PHASE_LABEL).indexOf(state.phase);
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: narrow ? 8 : 16, flexWrap: narrow ? "wrap" : "nowrap",
        padding: narrow ? "8px 12px" : "0 14px", height: narrow ? undefined : 64, flex: "none",
        borderBottom: `1px solid ${T.edge}`,
        background: "rgba(6,10,19,0.86)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
      }}
    >
      <div style={{ flex: "none", width: narrow ? 92 : 104 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 9 }}>
          <span style={{ fontFamily: MONO, fontSize: 13, color: T.amber, fontWeight: 600 }}>R{state.round}</span>
          <span key={state.phase} className="ti4-in-left" style={{ fontFamily: DISPLAY, fontSize: narrow ? 13 : 14.5, fontWeight: 600, color: T.ice, letterSpacing: "0.05em" }}>
            {PHASE_LABEL[state.phase]}
          </span>
        </div>
        {/* where in the round we are: four phases, the current one lit */}
        <div style={{ display: "flex", gap: 4, marginTop: 7 }} aria-hidden="true">
          {Object.keys(PHASE_LABEL).map((k, i) => (
            <span
              key={k}
              style={{
                flex: 1, height: 3, borderRadius: 99,
                background: i === at ? T.amberHi : i < at ? T.amberLo : "rgba(201,162,75,0.16)",
                boxShadow: i === at ? `0 0 9px ${hexA(T.amberHi, 0.8)}` : "none",
                transition: "background 600ms, box-shadow 600ms",
              }}
            />
          ))}
        </div>
      </div>

      <button
        onClick={() => dispatch({ type: paused ? "RESUME" : "PAUSE" })}
        title={paused ? "Resume" : "Pause"}
        style={{ display: "flex", alignItems: "center", gap: 7, padding: "0 11px", minHeight: 44, borderRadius: 8, border: `1px solid ${paused ? T.amber : T.edge}`, flex: "none" }}
      >
        <Icon name={paused ? "play" : "pause"} size={13} color={paused ? T.amberHi : T.faint} width={6} />
        <span style={{ fontFamily: MONO, fontSize: 13, color: paused ? T.amberHi : T.dim, fontWeight: 600 }}>{fmtClock(clock.game)}</span>
      </button>

      {/* Battle mode: purely visual, off unless someone wants a war on the walls */}
      <button
        onClick={onToggleBattle}
        aria-pressed={!!battle}
        aria-label={battle ? "Battle mode on" : "Battle mode off"}
        title={battle ? "Battle mode: on" : "Battle mode"}
        style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "0 11px", minHeight: 44, minWidth: 44, borderRadius: 8, flex: "none", order: narrow ? 4 : undefined,
          border: `1px solid ${battle ? "rgba(217,122,106,0.6)" : T.edge}`,
          background: battle ? "rgba(217,122,106,0.14)" : "transparent",
          color: battle ? "#f0b4a6" : T.faint,
          transition: "background 200ms, border-color 200ms, color 200ms",
        }}
      >
        <Icon name="battle" size={14} width={6} />
        {!narrow && (
          <span style={{ fontFamily: BODY, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase" }}>
            Battle
          </span>
        )}
      </button>

      {narrow && <div style={{ flex: 1 }} />}
      {narrow && <div style={{ order: 2, flexBasis: "100%", height: 0 }} />}
      <button onClick={onScores} aria-label="Scores" className="ti4-scroll" style={{ flex: 1, minWidth: 0, minHeight: 44, display: "flex", alignItems: "center", gap: 6, overflowX: "auto", justifyContent: "safe center", padding: 0, order: narrow ? 3 : undefined }}>
        {state.players.map((p) => {
          const c = colorOf(p.colorId).hex;
          const top = p.vp === lead && p.vp > 0;
          return (
            <div
              key={p.id}
              style={{
                display: "flex", alignItems: "center", gap: 7, padding: "6px 11px 6px 8px", borderRadius: 8, flex: "none",
                background: "rgba(0,0,0,0.3)", border: `1px solid ${top ? T.edgeUp : T.edge}`,
              }}
            >
              <Sigil id={p.factionId} size={19} color={c} width={7} />
              <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: top ? T.amberHi : T.ice }}><Roll value={p.vp} /></span>
            </div>
          );
        })}
      </button>

      <div style={{ display: "flex", gap: 6, flex: "none" }}>
        <IconBtn label="Undo" glyph={<Icon name="undo" size={19} width={5} />} onClick={onUndo} disabled={!canUndo} strong turn="-80deg" />
        <IconBtn label="Redo" glyph={<Icon name="redo" size={19} width={5} />} onClick={onRedo} disabled={!canRedo} turn="80deg" />
        <IconBtn label="Menu" glyph={<Icon name="menu" size={19} width={5} />} onClick={onMenu} />
      </div>
    </div>
  );
}

/* ============================================================
   SCORES PANEL
   ============================================================ */
function ScoresPanel({ open, onClose, state, dispatch, onEnd }) {
  return (
    <Modal open={open} onClose={onClose} title="Scores" width={620}>
      <div style={{ padding: "2px 4px 20px" }}><Race state={state} compact /></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {state.players.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", justifyContent: "space-between", padding: "12px 14px", background: "rgba(0,0,0,0.28)", border: `1px solid ${T.edge}`, borderRadius: 10 }}>
            <div style={{ flex: "1 1 170px", minWidth: 0 }}>
              <PlayerMark player={p} size={30} showName />
              <div style={{ fontFamily: MONO, fontSize: 11, color: T.faint, marginTop: 5, marginLeft: 41 }}>
                {fmtClock(p.totalMs)} at the table
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <Eyebrow style={{ marginBottom: 6 }}>Trade goods</Eyebrow>
              <Stepper value={p.tg} onChange={(v) => dispatch({ type: "ADJUST_TG", playerId: p.id, delta: v - p.tg })} max={50} />
            </div>
            <div style={{ textAlign: "center" }}>
              <Eyebrow style={{ marginBottom: 6 }}>Victory points</Eyebrow>
              <Stepper value={p.vp} onChange={(v) => dispatch({ type: "ADJUST_VP", playerId: p.id, delta: v - p.vp })} max={state.options.vpLimit} big />
            </div>
          </div>
        ))}
      </div>
      {state.players.some((p) => p.vp >= state.options.vpLimit) ? (
        <div
          style={{
            marginTop: 16, padding: "14px 16px", borderRadius: 11,
            border: `1px solid ${T.amber}`, background: "rgba(201,162,75,0.12)",
            display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
          }}
        >
          <span style={{ fontFamily: BODY, fontSize: 13, color: T.amberHi, fontWeight: 600, flex: 1, minWidth: 180 }}>
            Someone has reached {state.options.vpLimit} points. Ending here records the game to the archive.
          </span>
          <Btn tone="solid" onClick={onEnd} style={{ flex: "none" }}>End game</Btn>
        </div>
      ) : (
        <div style={{ marginTop: 16, fontFamily: BODY, fontSize: 12, color: T.faint }}>
          Every change here is undoable. Points go down as easily as up.
        </div>
      )}
    </Modal>
  );
}
/* ============================================================
   STRATEGY PHASE
   ============================================================ */
function currentPicker(state) {
  const per = picksPerPlayer(state.players.length);
  const ring = speakerOrder(state);
  const owned = (id) => Object.values(state.cards).filter((c) => c.ownerId === id).length;
  for (let r = 0; r < per; r++) {
    for (const p of ring) if (owned(p.id) < r + 1) return p;
  }
  return null;
}

/* Who picks when, start to finish, so nobody has to ask. */
function PickOrder({ state }) {
  const per = picksPerPlayer(state.players.length);
  const ring = speakerOrder(state);
  const owned = (id) => Object.values(state.cards).filter((c) => c.ownerId === id).length;
  const slots = [];
  for (let k = 0; k < per; k++) for (const p of ring) slots.push({ p, k, done: owned(p.id) > k });
  const now = slots.findIndex((x) => !x.done);
  return (
    <div className="ti4-in" style={{ "--d": "420ms", marginTop: 22, textAlign: "center" }}>
      <Eyebrow>Picking order</Eyebrow>
      <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
        {slots.map((x, i) => {
          const on = i === now;
          return (
            <div
              key={`${x.p.id}-${x.k}`}
              style={{
                width: 84, display: "flex", flexDirection: "column", alignItems: "center", gap: 7,
                opacity: x.done ? 0.38 : 1, transform: on ? "translateY(-4px) scale(1.12)" : "none",
                transition: "opacity 500ms, transform 520ms var(--e-spring)",
              }}
            >
              <Crest factionId={x.p.factionId} color={colorOf(x.p.colorId).hex} size={48} state={on ? "active" : i === now + 1 ? "next" : null} />
              <div style={{ fontFamily: BODY, fontSize: 12, fontWeight: 600, color: on ? T.amberHi : T.dim, maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {x.p.name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StrategyPhase({ state, dispatch }) {
  const picker = currentPicker(state);
  const done = !picker;
  const [swapA, setSwapA] = useState(null);
  const naalu = state.players.find((p) => p.factionId === "naalu");
  const zeroHolder = state.players.find((p) => p.id === state.zeroTokenId);
  const { w: vw, h: vh } = useViewport();
  const narrow = vw < NARROW;
  /* The same height whether cards are being picked or resolved, so the board
     holds still when the last one goes. */
  const [boxRef, box] = useBox();
  const cardH = narrow ? 104 : Math.round(clamp(((box.h || vh - 114) - (state.players.length > 6 ? 420 : 402)) / 2, 104, 206));
  const tall = cardH >= 150;
  const nameSize = clamp((((Math.min(vw, 1400) - 36) / (narrow ? 2 : 4)) - 50) * 0.088, 13, tall ? 18.5 : 16);
  const pickerRef = useRef(null);

  const onCard = (n, el) => {
    const card = state.cards[n];
    if (card.ownerId) {
      if (done && swapA !== null) {
        if (swapA !== n) dispatch({ type: "SWAP_CARDS", a: swapA, b: n });
        setSwapA(null);
      } else if (done) setSwapA(n);
      else dispatch({ type: "UNPICK_CARD", n });
      return;
    }
    if (picker) {
      fly(pickerRef.current, el, colorOf(picker.colorId).hex);
      dispatch({ type: "PICK_CARD", playerId: picker.id, n });
    }
  };

  return (
    <div ref={boxRef} className="ti4-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "16px 18px 18px", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, minHeight: 56, marginBottom: 16 }}>
        {picker ? (
          <div key={picker.id} className="ti4-in-left" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div ref={pickerRef} style={{ width: 52, height: 52 }}>
              <Crest factionId={picker.factionId} color={colorOf(picker.colorId).hex} size={52} state="active" />
            </div>
            <div>
              <Eyebrow>Choosing now</Eyebrow>
              <div style={{ fontFamily: DISPLAY, fontSize: 20, fontWeight: 600, color: T.ice, marginTop: 4 }}>{picker.name}</div>
            </div>
          </div>
        ) : (
          <div className="ti4-in" style={{ textAlign: "center" }}>
            <Eyebrow>All cards taken</Eyebrow>
            <div style={{ fontFamily: DISPLAY, fontSize: 18, fontWeight: 600, color: T.amberHi, marginTop: 5 }}>Resolve end of strategy phase</div>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: narrow ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))", gap: narrow ? 9 : 12 }}>
        {STRATEGIES.map((s, si) => {
          const card = state.cards[s.n];
          const owner = state.players.find((p) => p.id === card.ownerId);
          const selected = swapA === s.n;
          return (
            <button
              key={s.n}
              onClick={(e) => onCard(s.n, e.currentTarget)}
              data-n={s.n}
              className="ti4-deal"
              style={{
                "--d": `${si * 55}ms`,
                position: "relative", overflow: "hidden", isolation: "isolate",
                textAlign: "left", padding: tall ? "17px 18px 16px" : "13px 14px 12px", borderRadius: 13, minHeight: cardH, minWidth: 0,
                background: owner
                  ? `linear-gradient(160deg, ${hexA(s.hex, 0.16)}, ${T.hull} 55%)`
                  : `linear-gradient(135deg, ${hexA(s.hex, 0.08)}, ${hexA(s.hex, 0)} 60%), linear-gradient(180deg, rgba(17,26,45,0.9), rgba(10,16,30,0.9))`,
                border: `1px solid ${selected ? T.amberHi : owner ? T.edgeUp : "rgba(190,205,235,0.13)"}`,
                opacity: owner && !done ? 0.8 : 1,
                display: "flex", flexDirection: "column", justifyContent: "space-between",
                boxShadow: selected
                  ? `0 0 0 1px ${T.amberHi}`
                  : "0 1px 2px rgba(0,0,0,0.4), 0 16px 34px -14px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05)",
              }}
            >
              {!owner && (
                <StrategyMark
                  n={s.n} size={Math.round(cardH * 0.56)} color={s.hex} width={1.5}
                  style={{ position: "absolute", right: tall ? 16 : 8, bottom: tall ? 14 : 8, opacity: 0.72, zIndex: -1 }}
                />
              )}
              {/* the owner's character, looking out from behind the card */}
              {owner && (
                <div
                  key={owner.id}
                  className="ti4-art-in"
                  aria-hidden="true"
                  style={{
                    position: "absolute", top: 0, bottom: 0, right: 0, width: "62%", pointerEvents: "none", zIndex: -1, animationDelay: "340ms",
                    WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 74%)", maskImage: "linear-gradient(90deg, transparent 0%, #000 74%)",
                  }}
                >
                  <FactionArt id={owner.factionId} style={{ position: "absolute", inset: 0, opacity: 0.8 }} aspect={0.9} />
                </div>
              )}
              <div style={{ display: "flex", alignItems: "baseline", gap: narrow ? 8 : 11, minWidth: 0 }}>
                <span style={{ fontFamily: MONO, fontSize: tall && vw >= 900 ? 34 : 25, fontWeight: 600, color: s.hex, lineHeight: 1 }}>{s.n}</span>
                <span style={{ fontFamily: DISPLAY, fontSize: nameSize, fontWeight: 600, letterSpacing: "0.02em", color: T.ice, textShadow: "0 1px 8px rgba(4,6,13,0.95)" }}>{s.name}</span>
              </div>
              <div style={{ marginTop: 12, position: "relative" }}>
                {owner ? (
                  <div key={owner.id} className="ti4-in-left" style={{ "--d": "400ms", display: "flex", alignItems: "center", gap: 10 }}>
                    <Sigil id={owner.factionId} size={tall ? 34 : 26} color={colorOf(owner.colorId).hex} width={6} />
                    <span style={{ fontFamily: BODY, fontSize: tall ? 15 : 13, fontWeight: 600, color: T.ice, textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>{owner.name}</span>
                  </div>
                ) : card.tg > 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {Array.from({ length: Math.min(card.tg, 6) }).map((_, i) => (
                      <span key={i} style={{ width: 13, height: 13, borderRadius: 99, background: "rgba(201,162,75,0.24)", border: `1px solid ${T.amber}` }} />
                    ))}
                    <span style={{ fontFamily: MONO, fontSize: 12, color: T.amberHi, marginLeft: 2 }}>+{card.tg} TG</span>
                  </div>
                ) : (
                  <span style={{ fontFamily: BODY, fontSize: 11.5, color: T.dim, letterSpacing: "0.14em", textTransform: "uppercase" }}>Available</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {!done && <PickOrder state={state} />}

      {done && (
        <div className="ti4-rise" style={{ marginTop: 16, display: "grid", gridTemplateColumns: narrow ? "minmax(0, 1fr)" : "1fr 1fr", gap: 12 }}>
          <Panel pad={16}>
            <Eyebrow>Initiative 0 token</Eyebrow>
            <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim, margin: "9px 0 13px", lineHeight: 1.55 }}>
              {naalu
                ? "Naalu's Telepathic ability places it here. Move it if Gift of Prescience was given away."
                : "No Naalu in this game. Assign only if a promissory note puts the token in play."}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {state.players.map((p) => {
                const on = state.zeroTokenId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => dispatch({ type: "SET_ZERO_TOKEN", playerId: on ? null : p.id })}
                    style={{
                      display: "flex", alignItems: "center", gap: 7, padding: "0 13px", minHeight: 44, borderRadius: 8,
                      border: `1px solid ${on ? T.amber : T.edge}`,
                      background: on ? "rgba(201,162,75,0.14)" : "rgba(0,0,0,0.28)",
                    }}
                  >
                    <Sigil id={p.factionId} size={19} color={colorOf(p.colorId).hex} width={7} />
                    <span style={{ fontFamily: BODY, fontSize: 12, color: on ? T.amberHi : T.dim }}>{p.name}</span>
                  </button>
                );
              })}
            </div>
            {zeroHolder && (
              <div style={{ marginTop: 13, fontFamily: BODY, fontSize: 12.5, color: T.amberHi }}>
                {zeroHolder.name} acts first this round, before card 1.
              </div>
            )}
          </Panel>

          <Panel pad={16}>
            <Eyebrow>Swap strategy cards</Eyebrow>
            <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim, margin: "9px 0 13px", lineHeight: 1.55 }}>
              For Quantum Datahub Node, Acquiescence, or Imperial Arbiter. Tap one card, then its partner.
            </div>
            <div style={{ fontFamily: BODY, fontSize: 12.5, color: swapA ? T.amberHi : T.faint }}>
              {swapA ? `${STRATEGIES[swapA - 1].name} selected. Tap the card to trade it with.` : "Nothing selected."}
            </div>
            {swapA && <Btn tone="ghost" size="sm" style={{ marginTop: 12 }} onClick={() => setSwapA(null)}>Cancel swap</Btn>}
          </Panel>
        </div>
      )}

      <div style={{ flex: 1 }} />

      {done && (
        <div style={{ marginTop: 18, display: "flex", justifyContent: "center" }}>
          <Btn tone="solid" size="lg" style={{ minWidth: 320, fontFamily: DISPLAY, fontSize: 15 }} onClick={() => dispatch({ type: "BEGIN_ACTION_PHASE" })}>
            Start action phase
          </Btn>
        </div>
      )}
    </div>
  );
}
/* ============================================================
   ACTION PHASE — the seating ring
   ============================================================ */
/* The turn travelling round the table: a comet leaves the seat that just
   acted and follows the ring to the next one, in that player's colour. From
   the last seat back to the first it goes the long way, under the table, so
   a new lap looks like one. Undo sends it back the way it came. */
const COMET = 26;
function Comet({ from, to, w, h, color, trip }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!trip || !el || !el.children || !w || !h || reducedMotion()) return;
    const ang = (s) => Math.atan2(s.y - 50, s.x - 50);
    const a0 = ang(from);
    let a1 = ang(to);
    if (steppingBack()) { while (a1 > a0) a1 -= Math.PI * 2; if (a0 - a1 > Math.PI) a1 = ang(to); }
    else while (a1 < a0) a1 += Math.PI * 2;
    const dur = clamp(340 + Math.abs(a1 - a0) * 260, 480, 1150);
    const pt = (t) => {
      const e = t * t * (3 - 2 * t), a = a0 + (a1 - a0) * e;
      return `translate3d(${((0.5 + 0.5 * Math.cos(a)) * w).toFixed(1)}px,${((0.5 + 0.5 * Math.sin(a)) * h).toFixed(1)}px,0)`;
    };
    const running = [];
    [...el.children].forEach((dot, i) => {
      if (!dot.animate) return;
      const size = 1 - i / COMET, frames = [];
      for (let k = 0; k <= 32; k++) {
        const t = k / 32;
        frames.push({ transform: `${pt(t)} scale(${size.toFixed(2)})`, opacity: Math.min(1, t * 8) * Math.min(1, (1 - t) * 7) * size * size });
      }
      running.push(dot.animate(frames, { duration: dur, delay: i * 7, easing: "linear" }));
    });
    return () => running.forEach((x) => x.cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip]);
  return (
    <div ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: COMET }).map((_, i) => (
        <i key={i} style={{ position: "absolute", left: -9, top: -9, width: 18, height: 18, borderRadius: 99, opacity: 0, willChange: "transform", background: `radial-gradient(circle, #fff 0%, ${color} 34%, ${hexA(color, 0)} 70%)` }} />
      ))}
    </div>
  );
}

/* The biggest size at which a name still fits on one line. Measured, because
   "Sol" and "Naaz-Rokha" are not the same problem. */
let fitCtx = null;
function fitName(text, maxW, maxPx, minPx = 18) {
  if (!fitCtx && typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    fitCtx = cv && cv.getContext ? cv.getContext("2d") : null;
  }
  let at100 = String(text).length * 74;
  if (fitCtx && fitCtx.measureText) {
    fitCtx.font = `700 100px ${DISPLAY}`;
    const m = fitCtx.measureText(text);
    if (m && m.width > 0) at100 = m.width;
  }
  return Math.floor(clamp((maxW / (at100 * 1.03)) * 100, minPx, maxPx));
}

/* Whose turn it is. Built like the cards on the front page: dark glass, a
   hairline edge, and the character stepping out of the dark. The painting is
   the only bright thing on the screen, which is what carries across a room;
   the player's plastic is a tint in the shadow and the rim of the crest. */
function TurnCard({ player, w, h, turnMs, slow, options }) {
  const c = colorOf(player.colorId).hex;
  const k = h / 340;
  const banner = h < 150;
  const art = Math.round(h * (banner ? 0.86 : 1.06));
  const pad = Math.round(clamp(34 * k, 14, 42));
  const room = w - art * 0.92 - pad;
  const crest = Math.round(banner ? 34 : clamp(74 * k, 44, 92));
  const timers = options.turnTimers;
  const name = fitName(player.name, room, banner ? 28 : (timers ? 78 : 92) * k);
  /* how much of the slow-turn allowance is gone; the first sliver is only a speck */
  const gone = timers && options.apAlertSeconds > 0 ? turnMs / (options.apAlertSeconds * 1000) : 0;
  const mask = "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.4) 22%, #000 46%)";
  const house = factionOf(player.factionId)?.name;
  return (
    <div
      data-turn-card={player.id}
      style={{
        position: "relative", isolation: "isolate", overflow: "hidden", width: w, height: h, borderRadius: banner ? 13 : 18,
        background: "linear-gradient(180deg, #111a2d 0%, #0a101e 100%)",
        boxShadow: "0 2px 6px rgba(0,0,0,0.5), 0 34px 80px -12px rgba(0,0,0,0.85)",
      }}
    >
      {/* the player's colour, deep in the shadow the character steps out of */}
      <div key={`g${player.id}`} className="ti4-in-fade" aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -2, background: `linear-gradient(90deg, ${hexA(c, 0.05)} 0%, ${hexA(c, 0.26)} 74%, ${hexA(c, 0.26)} 100%)` }} />
      <div key={player.id} className="ti4-art-in" aria-hidden="true" style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: art, zIndex: -1, WebkitMaskImage: mask, maskImage: mask }}>
        <FactionArt id={player.factionId} aspect={art / h} style={{ position: "absolute", inset: 0 }} />
      </div>
      <div
        key={`t${player.id}`}
        style={{
          position: "absolute", left: 0, top: 0, bottom: 0, width: room + pad, paddingLeft: pad,
          display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0,
        }}
      >
        <div className="ti4-in" style={{ display: "flex", alignItems: "center", gap: Math.round(clamp(16 * k, 9, 20)), minWidth: 0 }}>
          <Crest
            factionId={player.factionId} color={c} size={crest} style={{ flex: "none", marginLeft: Math.round(-crest * 0.15) }}
            progress={gone > 0.12 ? gone : null}
          />
          <div style={{ fontFamily: BODY, fontSize: banner ? 11 : clamp(15 * k, 12, 18), fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", whiteSpace: "nowrap", color: slow ? T.danger : T.amberHi }}>
            {slow ? "Still thinking" : "Now playing"}
          </div>
        </div>
        <div className="ti4-in" style={{ "--d": "80ms", marginTop: banner ? 5 : Math.round(16 * k), fontFamily: DISPLAY, fontSize: name, fontWeight: 600, letterSpacing: "0.01em", lineHeight: 1.1, color: T.ice, whiteSpace: "nowrap" }}>
          {player.name}
        </div>
        {!banner && house !== player.name && (
          <div className="ti4-in" style={{ "--d": "120ms", fontFamily: BODY, fontSize: clamp(17 * k, 12.5, 21), color: T.dim, marginTop: Math.round(4 * k), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {house}
          </div>
        )}
        {timers && (
          <div style={{ display: "flex", alignItems: "baseline", gap: Math.round(clamp(16 * k, 9, 20)), whiteSpace: "nowrap", marginTop: banner ? 5 : Math.round(26 * k) }}>
            <span style={{ fontFamily: MONO, fontSize: banner ? 21 : clamp(46 * k, 26, 58), fontWeight: 400, letterSpacing: "-0.02em", lineHeight: 1, color: slow ? T.danger : T.amberHi }}>{fmtClock(turnMs)}</span>
            <span style={{ fontFamily: MONO, fontSize: clamp(16 * k, 11.5, 20), color: T.dim }}>{fmtClock(player.totalMs + turnMs)} total</span>
          </div>
        )}
      </div>
      {/* the edge, over everything: brighter where light would catch it */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", boxShadow: slow ? `inset 0 0 0 1.5px ${T.danger}` : "inset 0 0 0 1px rgba(233,209,145,0.26), inset 0 1px 0 rgba(255,244,214,0.22)", transition: "box-shadow 600ms" }} />
    </div>
  );
}

function ActionPhase({ state, dispatch, clock }) {
  const { w: vw } = useViewport();
  const narrow = vw < NARROW;
  const order = initiativeOrder(state);
  const active = order[state.activeIndex] || null;
  const livePlayer = active ? state.players.find((p) => p.id === active.id) : null;
  const allPassed = state.players.every((p) => p.passed);
  const turnMs = clock.turn;
  const slow = state.options.apAlertSeconds > 0 && turnMs > state.options.apAlertSeconds * 1000 && !allPassed;
  const [politicsFor, setPoliticsFor] = useState(null);
  /* Four people reaching for one iPad means the odd double tap.
     Turn-advancing buttons ignore a second press inside 450ms. */
  const lastTap = useRef(0);
  const [ringRef, ring] = useBox();
  const card = centreCardLayout(ring.w || 1100, ring.h || 520, state.players.length);
  const once = (fn) => () => {
    const t = Date.now();
    if (t - lastTap.current < 450) return;
    lastTap.current = t;
    fn();
  };

  const myCards = livePlayer
    ? Object.entries(state.cards)
        .filter(([, c]) => c.ownerId === livePlayer.id)
        .map(([n, c]) => ({ n: Number(n), used: c.used }))
        .sort((a, b) => a.n - b.n)
    : [];
  const unplayed = myCards.filter((c) => !c.used);
  const canPass = unplayed.length === 0;

  const playCard = (n) => {
    dispatch({ type: "TAKE_ACTION", kind: "strategic", cardN: n });
    if (n === 3) setPoliticsFor(livePlayer);
  };

  /* the last hand-over, for the comet; settled during render like Roll */
  const seat = useRef({ at: state.activeIndex, from: state.activeIndex, trip: 0 });
  if (seat.current.at !== state.activeIndex) seat.current = { at: state.activeIndex, from: seat.current.at, trip: seat.current.trip + 1 };

  const nextUp = (() => {
    for (let step = 1; step <= order.length; step++) {
      const cand = order[(state.activeIndex + step) % order.length];
      if (!cand.passed) return cand.id;
    }
    return null;
  })();


  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div
        ref={ringRef}
        style={{
          flex: card.mode === "banner" ? "none" : 1,
          position: "relative",
          minHeight: card.mode === "banner" ? 0 : 300,
          height: card.mode === "banner" ? 0 : undefined,
          overflow: "hidden",
          visibility: card.mode === "banner" ? "hidden" : "visible",
        }}
      >
        {/* Seats orbit the inner box. Its insets reserve exactly one half
            seat-chip on every side, so nothing can spill into the top bar. */}
        <div style={{ position: "absolute", top: SEAT_PAD_TOP, right: SEAT_PAD_X, bottom: SEAT_PAD_BOTTOM, left: SEAT_PAD_X }}>
          <div
            style={{
              position: "absolute", inset: 0, borderRadius: "50%",
              border: `1px solid ${T.edge}`,
              background: "radial-gradient(ellipse at center, rgba(201,162,75,0.05) 0%, rgba(4,6,13,0) 62%)",
            }}
          />
          {livePlayer && (
            <Comet
              from={seatSlots(order.length)[seat.current.from] || { x: 50, y: 0 }}
              to={seatSlots(order.length)[state.activeIndex] || { x: 50, y: 0 }}
              w={ring.w - 2 * SEAT_PAD_X} h={ring.h - SEAT_PAD_TOP - SEAT_PAD_BOTTOM}
              color={colorOf(livePlayer.colorId).hex} trip={seat.current.trip}
            />
          )}
        {/* Turn order reads left to right along the top of the ring:
            first to act on the left, last on the right. */}
        {(() => {
          const slots = seatSlots(order.length);
          const sc = seatScale(ring.w || 1100, order.length);
          return order.map((p, i) => {
            const { x, y } = slots[i];
            const isActive = active && p.id === active.id;
            const isNext = p.id === nextUp && !isActive;
            const init = initiativeOf(state, p.id);
            const c = colorOf(p.colorId).hex;
            const held = Object.entries(state.cards)
              .filter(([, card]) => card.ownerId === p.id)
              .map(([num, card]) => ({ n: Number(num), used: card.used }))
              .sort((a, b) => a.n - b.n);
            return (
              <div
                key={p.id}
                style={{
                  position: "absolute", left: `${x}%`, top: `${y}%`,
                  transform: `translate(-50%,-50%) scale(${sc})`,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  opacity: p.passed ? 0.36 : 1, width: CHIP_W,
                  filter: p.passed ? "grayscale(0.85)" : "none",
                  transition: "opacity 600ms, filter 600ms",
                  zIndex: isActive ? 3 : isNext ? 2 : 1,
                }}
              >
                <div
                  className={isActive ? "ti4-seat-on" : undefined}
                  style={{
                    animationDelay: seat.current.trip ? "440ms" : undefined,
                    position: "relative", width: 58, height: 58,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  {isActive && <span className="ti4-shock ti4-shock-land" style={{ inset: 4 }} />}
                  <Crest
                    factionId={p.factionId}
                    color={c}
                    size={58}
                    state={isActive ? "active" : isNext ? "next" : null}
                  />
                  <div
                    style={{
                      position: "absolute", bottom: -7, right: -9, minWidth: 25, height: 25, padding: "0 6px",
                      borderRadius: 99,
                      background: init === 0 ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : T.hullHi,
                      border: `1px solid ${init === 0 ? T.amberHi : T.edgeUp}`,
                      color: init === 0 ? "#1a1305" : T.ice,
                      fontFamily: MONO, fontSize: 13.5, fontWeight: 600,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}
                    title={`Initiative ${init === 99 ? "unset" : init}`}
                  >
                    {init === 99 ? "\u2013" : init}
                  </div>
                  {state.speakerId === p.id && (
                    <div
                      style={{
                        position: "absolute", top: -17, left: "50%", transform: "translateX(-50%)",
                        padding: "2px 8px", borderRadius: 20, whiteSpace: "nowrap",
                        background: "rgba(6,10,19,0.94)", border: `1px solid ${T.amber}`,
                        color: T.amberHi, fontFamily: BODY, fontSize: 9, fontWeight: 700, letterSpacing: "0.14em",
                      }}
                    >
                      SPEAKER
                    </div>
                  )}
                </div>

                <div
                  style={{
                    fontFamily: DISPLAY, fontSize: 13, fontWeight: 600, color: isActive ? T.ice : T.dim,
                    textAlign: "center", lineHeight: 1.2, width: "100%", marginTop: 2,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}
                >
                  {p.name}
                </div>

                {/* strategy cards still in hand, dimmed once played */}
                <div style={{ display: "flex", gap: 4, minHeight: 21, alignItems: "center" }}>
                  {held.map((card) => {
                    const sc = STRATEGIES[card.n - 1];
                    return (
                      <span
                        key={card.n}
                        title={`${sc.name}${card.used ? " (played)" : ""}`}
                        style={{
                          width: 21, height: 21, borderRadius: 5, flex: "none",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontFamily: MONO, fontSize: 12, fontWeight: 600,
                          background: card.used ? "transparent" : sc.hex,
                          border: `1px solid ${card.used ? "rgba(234,229,214,0.22)" : sc.hex}`,
                          color: card.used ? "rgba(234,229,214,0.4)" : "#0b0d12",
                          opacity: card.used ? 0.45 : 1,
                        }}
                      >
                        {card.n}
                      </span>
                    );
                  })}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ fontFamily: MONO, fontSize: 13, color: T.ice }}><Roll value={p.vp} /></span>
                  <span style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", color: T.faint }}>VP</span>
                </div>

                <div
                  data-seat-status={p.id}
                  style={{
                    fontFamily: BODY, fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase",
                    padding: "2px 8px", borderRadius: 20, whiteSpace: "nowrap",
                    color: isActive ? "#1a1305" : isNext ? T.amberHi : T.faint,
                    background: isActive ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : "transparent",
                    border: `1px solid ${isActive ? T.amber : isNext ? "rgba(201,162,75,0.5)" : "transparent"}`,
                  }}
                >
                  {p.passed ? "Passed" : isActive ? "Playing" : isNext ? "Up next" : "Waiting"}
                </div>
              </div>
            );
          });
        })()}

          <div style={{ position: "absolute", left: "50%", top: card.y, transform: "translate(-50%,-50%)", width: allPassed ? "min(420px, 80%)" : card.w, display: card.mode === "centre" ? "block" : "none" }}>
          {allPassed ? (
            <Panel style={{ textAlign: "center", padding: "26px 20px" }}>
              <Eyebrow>Every player has passed</Eyebrow>
              <div style={{ fontFamily: DISPLAY, fontSize: 16, fontWeight: 600, color: T.ice, margin: "12px 0 18px" }}>
                Round {state.round} action phase complete
              </div>
              <Btn tone="solid" full onClick={() => dispatch({ type: "BEGIN_STATUS_PHASE" })}>Go to status phase</Btn>
            </Panel>
          ) : livePlayer ? (
            <TurnCard player={livePlayer} w={card.w} h={card.h} turnMs={turnMs} slow={slow} options={state.options} />
          ) : null}
          </div>
        </div>
      </div>

      {card.mode === "banner" && (
        allPassed ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "0 16px 10px", padding: "11px 14px", borderRadius: 11, border: `1px solid ${T.edge}`, background: "rgba(0,0,0,0.34)", flex: "none" }}>
            <span style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim, flex: 1 }}>Everyone has passed.</span>
            <Btn tone="solid" size="sm" onClick={() => dispatch({ type: "BEGIN_STATUS_PHASE" })}>Status phase</Btn>
          </div>
        ) : livePlayer ? (
          <div style={{ margin: "12px 16px 14px", flex: "none" }}>
            <TurnCard player={livePlayer} w={Math.min(vw - 32, 620)} h={132} turnMs={turnMs} slow={slow} options={state.options} />
          </div>
        ) : null
      )}

      {/* The ring already shows the order of play. The strip only appears
          when the window is too narrow for the ring to draw at all. */}
      {card.mode === "banner" && (
      <div className="ti4-scroll" style={{ flex: "0 1 auto", minHeight: 0, overflowY: "auto", padding: "0 16px 12px" }}>
        <Eyebrow style={{ marginBottom: 8 }}>Turn order · round {state.round}</Eyebrow>
        <div className="ti4-scroll" style={{ display: "flex", flexDirection: narrow ? "column" : "row", gap: narrow ? 7 : 0, alignItems: "stretch", overflowX: narrow ? "visible" : "auto", paddingBottom: 2 }}>
          {order.map((p, i) => {
            const init = initiativeOf(state, p.id);
            const isActive = active && p.id === active.id;
            const isNext = p.id === nextUp && !isActive;
            return (
              <React.Fragment key={p.id}>
                {i > 0 && !narrow && (
                  <div style={{ display: "flex", alignItems: "center", padding: "0 7px", flex: "none" }}>
                    <Icon name="chevronRight" size={13} color={T.faint} width={7} />
                  </div>
                )}
                <div
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "9px 15px 9px 9px", borderRadius: 9, flex: "none",
                    border: `1px solid ${isActive ? T.amber : isNext ? T.edgeUp : T.edge}`,
                    background: isActive ? "rgba(201,162,75,0.14)" : p.passed ? "transparent" : "rgba(0,0,0,0.3)",
                    opacity: p.passed ? 0.4 : 1,
                  }}
                >
                  <div
                    style={{
                      width: 34, height: 34, borderRadius: 8, flex: "none",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: init === 0 ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : isActive ? "rgba(201,162,75,0.2)" : "rgba(0,0,0,0.4)",
                      border: `1px solid ${init === 0 ? T.amberHi : T.edge}`,
                      color: init === 0 ? "#1a1305" : T.ice,
                      fontFamily: MONO, fontSize: 17, fontWeight: 600,
                    }}
                  >
                    {init === 99 ? "\u2013" : init}
                  </div>
                  <Sigil id={p.factionId} size={22} color={colorOf(p.colorId).hex} width={7} />
                  <div>
                    <div style={{ fontFamily: DISPLAY, fontSize: 13.5, fontWeight: 600, color: isActive ? T.ice : T.dim, lineHeight: 1.2, textDecoration: p.passed ? "line-through" : "none" }}>
                      {p.name}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3 }}>
                      {Object.entries(state.cards)
                        .filter(([, card2]) => card2.ownerId === p.id)
                        .map(([num, card2]) => ({ n: Number(num), used: card2.used }))
                        .sort((a, b) => a.n - b.n)
                        .map((card2) => {
                          const sc2 = STRATEGIES[card2.n - 1];
                          return (
                            <span
                              key={card2.n}
                              title={`${sc2.name}${card2.used ? " (played)" : ""}`}
                              style={{
                                width: 18, height: 18, borderRadius: 4, flex: "none",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontFamily: MONO, fontSize: 10.5, fontWeight: 600,
                                background: card2.used ? "transparent" : sc2.hex,
                                border: `1px solid ${card2.used ? "rgba(234,229,214,0.22)" : sc2.hex}`,
                                color: card2.used ? "rgba(234,229,214,0.4)" : "#0b0d12",
                                opacity: card2.used ? 0.45 : 1,
                              }}
                            >
                              {card2.n}
                            </span>
                          );
                        })}
                      {p.passed && (
                        <span style={{ fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint }}>Passed</span>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      )}

      {card.mode === "banner" && <div style={{ flex: 1 }} />}

      {!allPassed && livePlayer && (
        <div style={{ borderTop: `1px solid ${T.edge}`, background: "rgba(6,10,19,0.9)", flex: "none" }}>
          <div style={{ display: "flex", alignItems: "stretch", gap: 10, padding: narrow ? "12px 12px 10px" : "14px 16px", flexWrap: narrow ? "wrap" : "nowrap" }}>
            {myCards.map((c) => {
              const s = STRATEGIES[c.n - 1];
              return (
                <Btn
                  key={c.n}
                  data-play={c.n}
                  tone="card"
                  accent={s.hex}
                  size="lg"
                  disabled={c.used}
                  onClick={once(() => playCard(c.n))}
                  style={{ minHeight: narrow ? 56 : 64, minWidth: 0, flex: narrow ? "1 1 40%" : "0 1 auto", padding: vw < 900 ? "0 14px" : "0 24px", fontSize: vw < 900 ? 13 : 15, letterSpacing: vw < 900 ? "0.08em" : "0.13em", opacity: c.used ? 0.3 : 1 }}
                >
                  <span style={{ fontFamily: MONO, fontSize: vw < 900 ? 19 : 23, color: s.hex }}>{c.n}</span>
                  <StrategyMark n={c.n} size={vw < 900 ? 20 : 25} width={3.2} color={s.hex} />
                  {c.used ? `${s.name} played` : s.name}
                </Btn>
              );
            })}
            <Btn
              tone="steel"
              size="lg"
              onClick={once(() => dispatch({ type: "TAKE_ACTION", kind: "tactical" }))}
              style={{ minHeight: narrow ? 56 : 64, minWidth: 0, flex: narrow ? "1 1 60%" : 1, padding: "0 14px", fontSize: vw < 900 ? 13 : 15, letterSpacing: vw < 900 ? "0.08em" : "0.13em" }}
            >
              Tactical or component
            </Btn>
            <Btn
              tone="danger"
              size="lg"
              disabled={!canPass}
              onClick={once(() => dispatch({ type: "PASS" }))}
              title={canPass ? "End your round" : "Play your strategy card first"}
              style={{ minHeight: narrow ? 56 : 64, minWidth: narrow ? 92 : vw < 900 ? 100 : 155, padding: "0 14px", fontSize: vw < 900 ? 13 : 15 }}
            >
              Pass
            </Btn>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "0 16px 12px" }}>
            <span style={{ fontFamily: BODY, fontSize: 12.5, color: canPass ? T.dim : T.amberHi }}>
              {canPass
                ? "Everything played. Pass whenever you are done."
                : `Cannot pass yet: ${unplayed.map((c) => STRATEGIES[c.n - 1].name).join(" and ")} still unplayed.`}
            </span>
            <div style={{ flex: 1 }} />
            <Btn tone="ghost" size="sm" onClick={once(() => dispatch({ type: "SKIP_TURN" }))} title="Move on without recording an action" style={{ whiteSpace: "nowrap" }}>Skip turn</Btn>
          </div>
        </div>
      )}

      <Modal open={!!politicsFor} onClose={() => setPoliticsFor(null)} title="Politics — choose the new Speaker" width={520}>
        <div style={{ fontFamily: BODY, fontSize: 13, color: T.dim, marginBottom: 16, lineHeight: 1.6 }}>
          {politicsFor?.name} played Politics and chooses who gains the Speaker token. They may keep it themselves.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {state.players.map((p) => {
            const on = state.speakerId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => { dispatch({ type: "SET_SPEAKER", playerId: p.id }); setPoliticsFor(null); }}
                style={{
                  display: "flex", alignItems: "center", gap: 13, padding: "14px 15px", borderRadius: 10, textAlign: "left", minHeight: 54,
                  border: `1px solid ${on ? T.amber : T.edge}`,
                  background: on ? "rgba(201,162,75,0.12)" : "rgba(0,0,0,0.3)",
                }}
              >
                <Sigil id={p.factionId} size={26} color={colorOf(p.colorId).hex} width={6} />
                <span style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice, flex: 1 }}>{p.name}</span>
                {on && <span style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: T.amberHi }}>Current</span>}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
          <Btn tone="ghost" onClick={() => setPoliticsFor(null)}>Decide later</Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ============================================================
   STATUS PHASE
   ============================================================ */
/* Segments that light up as a checklist fills, and glow once it is full. */
function Progress({ done, total }) {
  return (
    <div style={{ display: "flex", gap: 5 }} aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          style={{
            width: 26, height: 5, borderRadius: 99,
            background: i < done ? `linear-gradient(90deg, ${T.amber}, ${T.amberHi})` : "rgba(201,162,75,0.14)",
            transform: i < done ? "scaleY(1.25)" : "none",
            transition: `background 300ms ${i * 20}ms, transform 420ms var(--e-spring)`,
          }}
        />
      ))}
    </div>
  );
}

function StatusPhase({ state, dispatch }) {
  const [askMecatol, setAskMecatol] = useState(false);
  const done = state.statusSteps.filter(Boolean).length;
  const { w: vw } = useViewport();
  const narrow = vw < NARROW;
  const [boxRef, box] = useBox();
  const H = box.h || 700;
  const n = state.players.length;
  const lead = Math.max(...state.players.map((p) => p.vp));
  /* rows take the height there is, between a fingertip and comfortable */
  const rowH = narrow ? 58 : Math.floor(clamp((H - 170) / STATUS_STEPS.length, 46, 61));
  /* side by side there is room to run the race in the score rows themselves */
  const inline = vw >= 1000;
  const scoreH = inline ? Math.floor(clamp((H - 162) / n, 48, 74)) : 53;

  /* The question is not closed first: it leaves with the phase it belongs to,
     in one movement instead of two. */
  const toAgenda = () => dispatch({ type: "BEGIN_AGENDA_PHASE" });
  const claimAndGo = () => { dispatch({ type: "SET_CUSTODIANS", value: true }); toAgenda(); };
  const skipToRound = () => dispatch({ type: "NEXT_ROUND" });

  return (
    <div ref={boxRef} className="ti4-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "14px 18px", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))", gap: 14, alignItems: "start" }}>
        <Panel pad={12}>
          <Eyebrow style={{ padding: "2px 12px 6px" }}>Status phase, in order</Eyebrow>
          {STATUS_STEPS.map((step, i) => (
            <CheckRow
              key={i}
              h={rowH}
              index={i + 1}
              label={step}
              checked={state.statusSteps[i]}
              onToggle={() => dispatch({ type: "TOGGLE_STATUS_STEP", index: i })}
            />
          ))}
        </Panel>

        <Panel pad={inline ? 14 : 16}>
          <Eyebrow>{inline ? `Score objectives, first to ${state.options.vpLimit}` : "Score objectives"}</Eyebrow>
          <div style={{ marginTop: inline ? 6 : 14, display: "flex", flexDirection: "column" }}>
            {state.players.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: scoreH }}>
                {inline
                  ? <div style={{ flex: "0 0 112px", minWidth: 0, fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                  : <PlayerMark player={p} size={28} showName style={{ flex: 1, minWidth: 0 }} />}
                {inline && <div style={{ flex: 1, minWidth: 0 }}><Lane player={p} limit={state.options.vpLimit} tok={30} lead={lead} /></div>}
                <Stepper value={p.vp} max={state.options.vpLimit} onChange={(v) => dispatch({ type: "ADJUST_VP", playerId: p.id, delta: v - p.vp })} />
              </div>
            ))}
          </div>
          {!inline && <Rule label={`The race to ${state.options.vpLimit}`} style={{ margin: "20px 0 14px" }} />}
          {!inline && <Race state={state} compact={n > 5} />}
        </Panel>
      </div>

      <div style={{ flex: 1 }} />

      <PhaseFoot done={done} total={STATUS_STEPS.length} narrow={narrow} note={state.custodiansTaken ? "Mecatol Rex is claimed, so the council sits every round" : null}>
        {state.custodiansTaken
          ? <Btn tone="solid" size="lg" style={{ minWidth: 300, fontFamily: DISPLAY, fontSize: 15 }} onClick={toAgenda}>Go to agenda phase</Btn>
          : <Btn tone="solid" size="lg" style={{ minWidth: 300, fontFamily: DISPLAY, fontSize: 15 }} onClick={() => setAskMecatol(true)}>End status phase</Btn>}
      </PhaseFoot>

      <Modal open={askMecatol} onClose={() => setAskMecatol(false)} title="Mecatol Rex" width={520}>
        <div style={{ fontFamily: DISPLAY, fontSize: 17, fontWeight: 600, color: T.ice, lineHeight: 1.5, marginBottom: 10 }}>
          Has the custodians token been removed from Mecatol Rex?
        </div>
        <div style={{ fontFamily: BODY, fontSize: 13, color: T.dim, lineHeight: 1.6, marginBottom: 22 }}>
          The agenda phase only begins once a player has spent 6 influence to take the token. Once that happens, the council sits at the end of every round from here on.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Btn tone="solid" size="lg" full onClick={claimAndGo}>Yes, it has been taken</Btn>
          <Btn size="lg" full onClick={skipToRound}>Not yet, start round {state.round + 1}</Btn>
        </div>
      </Modal>
    </div>
  );
}
/* ============================================================
   AGENDA PHASE
   A checklist for the process, and a counter per faction so the
   table can see how much unspent influence everyone has left.
   ============================================================ */
function AgendaPhase({ state, dispatch }) {
  const ag = state.agenda;
  const order = useMemo(() => voteOrder(state), [state.players, state.speakerId]);
  const doneCount = ag.steps.filter(Boolean).length;
  const { w: vw } = useViewport();
  const narrow = vw < NARROW;
  const [boxRef, box] = useBox();
  const H = box.h || 700;
  const rowH = narrow ? 56 : Math.floor(clamp((H - 214) / AGENDA_STEP_COUNT, 44, 58));
  const voteH = Math.floor(clamp((H - 188) / order.length - 6, 48, 82));

  /* flatten the sections so each row keeps a stable global index */
  let cursor = 0;
  const sections = AGENDA_SECTIONS.map((sec) => {
    const rows = sec.steps.map((label) => ({ label, index: cursor++ }));
    return { title: sec.title, rows };
  });

  const ordinal = (i) => ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][i] || `${i + 1}th`;

  return (
    <div ref={boxRef} className="ti4-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "14px 18px", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))", gap: 14, alignItems: "start" }}>
        <Panel pad={12}>
          {sections.map((sec, si) => (
            <div key={sec.title}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: si === 0 ? "2px 12px 4px" : "12px 12px 4px" }}>
                <span style={{ fontFamily: DISPLAY, fontSize: 13, lineHeight: 1.25, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: T.amber }}>
                  {sec.title}
                </span>
                <div style={{ flex: 1, height: 1, background: T.edge }} />
              </div>
              {sec.rows.map((row) => (
                <CheckRow
                  key={row.index}
                  h={rowH}
                  label={row.label}
                  checked={ag.steps[row.index]}
                  onToggle={() => dispatch({ type: "TOGGLE_AGENDA_STEP", index: row.index })}
                />
              ))}
            </div>
          ))}
        </Panel>

        <Panel pad={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Eyebrow>Unspent influence</Eyebrow>
              <div style={{ fontFamily: BODY, fontSize: 12, color: T.faint, marginTop: 5 }}>In voting order. Count down as votes are cast.</div>
            </div>
            <Btn tone="ghost" size="sm" onClick={() => dispatch({ type: "RESET_INFLUENCE" })}>Clear all</Btn>
          </div>

          {/* one line a player, so the voting order reads straight down */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {order.map((p, i) => {
              const v = ag.influence[p.id] || 0;
              const isSpeaker = state.speakerId === p.id;
              const zeal = p.factionId === "argent" && i === 0;
              const bump = (d) => dispatch({ type: "ADJUST_INFLUENCE", playerId: p.id, delta: d });
              const key = (d, label) => (
                <button
                  onClick={() => bump(d)}
                  disabled={d < 0 && v <= 0}
                  aria-label={label}
                  style={{
                    width: 44, height: 44, flex: "none", borderRadius: 9, border: `1px solid ${Math.abs(d) === 1 ? T.edge : "transparent"}`,
                    background: Math.abs(d) === 1 ? "rgba(0,0,0,0.4)" : "transparent", color: Math.abs(d) === 1 ? T.amber : T.dim,
                    fontFamily: MONO, fontSize: Math.abs(d) === 1 ? 21 : 14, opacity: d < 0 && v <= 0 ? 0.26 : 1,
                  }}
                >
                  {d < 0 ? "\u2212" : "+"}{Math.abs(d) === 1 ? "" : Math.abs(d)}
                </button>
              );
              return (
                <div
                  key={p.id}
                  style={{
                    display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "2px 8px", minHeight: voteH, padding: "1px 4px 1px 12px", borderRadius: 10,
                    border: `1px solid ${v > 0 ? T.edgeUp : T.edge}`, background: "rgba(0,0,0,0.3)", transition: "border-color 300ms",
                  }}
                >
                  <div style={{ flex: "1 1 150px", minWidth: 0, minHeight: 34, display: "flex", alignItems: "center", gap: 11 }}>
                    <span
                      style={{ width: 34, flex: "none", fontFamily: MONO, fontSize: 12, color: isSpeaker || zeal ? T.amberHi : T.faint }}
                      title={zeal ? "Argent Flight votes first (Zeal)" : isSpeaker ? "Speaker votes last" : "Voting position"}
                    >
                      {zeal ? "ZEAL" : isSpeaker ? "LAST" : ordinal(i)}
                    </span>
                    <Sigil id={p.factionId} size={26} color={colorOf(p.colorId).hex} width={6} />
                    <div style={{ minWidth: 0, fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.name}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 3, flex: "none" }}>
                    {key(-5, "five less influence")}
                    {key(-1, "one less influence")}
                    <div style={{ fontFamily: MONO, fontSize: 27, fontWeight: 600, color: v > 0 ? T.ice : T.faint, minWidth: 48, textAlign: "center", lineHeight: 1 }}>
                      <Roll value={v} />
                    </div>
                    {key(1, "one more influence")}
                    {key(5, "five more influence")}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <div style={{ flex: 1 }} />

      <PhaseFoot done={doneCount} total={AGENDA_STEP_COUNT} narrow={narrow}>
        <Btn tone="solid" size="lg" style={{ minWidth: 300, fontFamily: DISPLAY, fontSize: 15 }} onClick={() => dispatch({ type: "NEXT_ROUND" })}>
          Start round {state.round + 1}
        </Btn>
      </PhaseFoot>
    </div>
  );
}

/* ============================================================
   END OF GAME
   ============================================================ */
function VpChart({ state }) {
  const series = state.vpHistory;
  const W = 900, H = 200, padL = 34, padB = 26, padT = 12, padR = 12;
  const maxV = Math.max(state.options.vpLimit, ...series.flatMap((s) => Object.values(s.vps)));
  const xs = (i) => padL + (i / Math.max(1, series.length - 1)) * (W - padL - padR);
  const ys = (v) => H - padB - (v / maxV) * (H - padB - padT);
  return (
    <>
      <Rule label="Points over time" />
      <div style={{ overflowX: "auto" }} className="ti4-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 560, display: "block" }}>
          {[0, Math.round(maxV / 2), maxV].map((v) => (
            <g key={v}>
              <line x1={padL} y1={ys(v)} x2={W - padR} y2={ys(v)} stroke={T.edge} strokeWidth="1" />
              <text x={padL - 8} y={ys(v) + 4} textAnchor="end" fill={T.faint} fontSize="11" fontFamily={MONO}>{v}</text>
            </g>
          ))}
          {series.map((s, i) => (
            <text key={i} x={xs(i)} y={H - 8} textAnchor="middle" fill={T.faint} fontSize="11" fontFamily={MONO}>R{s.round}</text>
          ))}
          {state.players.map((p, pi) => (
            <g key={p.id}>
              <path
                d={series.map((s, i) => `${i ? "L" : "M"}${xs(i)},${ys(s.vps[p.id] ?? 0)}`).join(" ")}
                pathLength="1" strokeDasharray="1" className="ti4-draw"
                style={{ "--d": `${300 + pi * 140}ms` }}
                fill="none" stroke={colorOf(p.colorId).hex} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.9"
              />
              {series.map((s, i) => (
                <circle key={i} cx={xs(i)} cy={ys(s.vps[p.id] ?? 0)} r="3" fill={colorOf(p.colorId).hex}
                  className="ti4-in-fade" style={{ "--d": `${500 + pi * 140 + i * 90}ms` }} />
              ))}
            </g>
          ))}
        </svg>
      </div>
    </>
  );
}

function TimeAtTable({ players, totalMs }) {
  const narrow = useViewport().w < NARROW;
  const ranked = [...players].sort((a, b) => b.totalMs - a.totalMs);
  const max = Math.max(1, ...ranked.map((p) => p.totalMs));
  const summed = ranked.reduce((n, p) => n + p.totalMs, 0) || 1;
  const withTurns = ranked.filter((p) => p.turns > 0);
  const slowest = withTurns.length
    ? withTurns.reduce((a, b) => (b.totalMs / b.turns > a.totalMs / a.turns ? b : a))
    : null;
  return (
    <>
      <Rule label="Time at the table" />
      <Panel pad={10}>
        {ranked.map((p, i) => (
          <div
            key={p.id}
            style={{
              display: "flex", alignItems: "center", gap: 13, padding: "11px 10px",
              borderBottom: i === ranked.length - 1 ? "none" : `1px solid ${T.edge}`,
            }}
          >
            <Sigil id={p.factionId} size={26} color={colorOf(p.colorId).hex} width={6} />
            <div style={{ width: narrow ? undefined : 150, flex: narrow ? 1 : "none", minWidth: 0 }}>
              <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {p.name}
              </div>
              <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {factionLine(p)}
              </div>
            </div>
            <div style={{ display: narrow ? "none" : "block", flex: 1, minWidth: 50, height: 12, borderRadius: 99, background: "rgba(0,0,0,0.42)", border: `1px solid ${T.edge}`, overflow: "hidden" }}>
              <div className="ti4-grow" style={{ "--d": `${400 + i * 110}ms`, width: `${(p.totalMs / max) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${colorOf(p.colorId).hex}55, ${colorOf(p.colorId).hex})`, boxShadow: `0 0 12px ${hexA(colorOf(p.colorId).hex, 0.5)}` }} />
            </div>
            <div style={{ textAlign: "right", flex: "none", width: narrow ? "auto" : 156 }}>
              <div style={{ fontFamily: MONO, fontSize: 15, color: T.ice, fontWeight: 600 }}>{fmtClock(p.totalMs)}</div>
              <div style={{ fontFamily: BODY, fontSize: 10, color: T.faint }}>
                {Math.round((p.totalMs / summed) * 100)}% · {plural(p.turns, "turn")} · {p.turns ? fmtClock(p.totalMs / p.turns) : "\u2013"} avg
              </div>
            </div>
          </div>
        ))}
      </Panel>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 10, fontFamily: BODY, fontSize: 11.5, color: T.faint, flexWrap: "wrap" }}>
        <span>Turns accounted for {fmtClock(summed)} of the {fmtClock(totalMs)} elapsed. The rest was table talk.</span>
        {slowest && <span style={{ color: T.amberLo }}>Longest average turn: {slowest.name} at {fmtClock(slowest.totalMs / slowest.turns)}</span>}
      </div>
    </>
  );
}

/* A one-off burst of confetti in the winner's colour, falling once. */
function Confetti({ seed, color }) {
  const bits = useMemo(() => {
    const rnd = seeded(String(seed));
    const palette = [color, color, T.amberHi, T.amber, T.ice];
    return Array.from({ length: 80 }, (_, i) => ({
      left: `${(rnd() * 100).toFixed(1)}%`,
      x: `${Math.round((rnd() - 0.5) * 260)}px`,
      rot: `${Math.round((rnd() - 0.5) * 1440)}deg`,
      t: `${Math.round(2600 + rnd() * 2200)}ms`,
      d: `${Math.round(300 + rnd() * 1600)}ms`,
      w: 5 + Math.round(rnd() * 6),
      h: 8 + Math.round(rnd() * 8),
      c: palette[i % palette.length],
      round: rnd() > 0.7,
    }));
  }, [seed, color]);
  return (
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 40 }}>
      {bits.map((b, i) => (
        <span
          key={i}
          className="ti4-confetti"
          style={{
            left: b.left, width: b.w, height: b.round ? b.w : b.h, borderRadius: b.round ? 99 : 2, background: b.c,
            "--x": b.x, "--rot": b.rot, "--t": b.t, "--d": b.d,
          }}
        />
      ))}
    </div>
  );
}

function Summary({ state, clock, onNewGame, onMenu, onArchive }) {
  const ranked = standings(state);
  const winner = ranked[0];
  const crowned = winner.vp >= state.options.vpLimit;

  return (
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "32px 22px 44px", position: "relative", zIndex: 2 }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <Confetti seed={state.gameId || winner.id} color={colorOf(winner.colorId).hex} />
          <div className="ti4-in-fade">
            <Eyebrow style={{ letterSpacing: "0.42em", color: T.amber }}>{crowned ? "The imperium has a new throne" : "The war ends early, with one house ahead"}</Eyebrow>
          </div>
          <div style={{ position: "relative", display: "flex", justifyContent: "center", margin: "26px 0 50px" }}>
            <div
              aria-hidden="true"
              style={{
                position: "absolute", left: "50%", top: "50%", width: 560, height: 560, marginLeft: -280, marginTop: -280, pointerEvents: "none",
                background: `radial-gradient(circle, ${hexA(factionOf(winner.factionId)?.c || T.amber, 0.6)} 0%, rgba(0,0,0,0) 62%)`,
              }}
              className="ti4-in-fade"
            />
            <div style={{ position: "relative" }}>
              <HoloCard id={winner.factionId} height={320} enterDelay="150ms" inPage />
              <div className="ti4-stamp" style={{ position: "absolute", left: "50%", bottom: -36, marginLeft: -38, animationDelay: "800ms" }}>
                <Crest factionId={winner.factionId} color={colorOf(winner.colorId).hex} size={76} state="active" />
              </div>
            </div>
          </div>
          <div className="ti4-name-in" style={{ animationDelay: "900ms" }}>
            <GoldTitle size={34} shine>{winner.name}</GoldTitle>
          </div>
          <div style={{ fontFamily: BODY, fontSize: 13, color: T.dim, marginTop: 8 }}>
            {factionOf(winner.factionId)?.name} · {plural(winner.vp, "victory point")}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 13, color: T.faint, marginTop: 14 }}>
            {plural(state.round, "round")} · {fmtClock(clock.game)}
          </div>
          <div style={{ fontFamily: BODY, fontSize: 11.5, color: T.amberLo, marginTop: 10, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Saved to the archive
          </div>
        </div>

        {state.vpHistory.length > 1 && <VpChart state={state} />}

        <TimeAtTable players={state.players} totalMs={clock.game} />

        <Rule label="Final standings" />
        <div style={{ overflowX: "auto" }} className="ti4-scroll">
          <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: BODY, fontSize: 13, minWidth: 660 }}>
            <thead>
              <tr>
                {["", "Player", "VP", "Time at table", "Turns", "Avg turn", "Actions", "Strategic", "Speaker"].map((h, i) => (
                  <th
                    key={i}
                    style={{
                      textAlign: i < 2 ? "left" : "right", padding: "9px 10px", borderBottom: `1px solid ${T.edgeUp}`,
                      fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint, fontWeight: 600, whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ranked.map((p, i) => {
                const cell = { padding: "11px 10px", borderBottom: `1px solid ${T.edge}`, textAlign: "right", fontFamily: MONO, color: T.dim };
                return (
                  <tr key={p.id}>
                    <td style={{ padding: "11px 10px", borderBottom: `1px solid ${T.edge}` }}>
                      <Sigil id={p.factionId} size={24} color={colorOf(p.colorId).hex} width={6} />
                    </td>
                    <td style={{ padding: "11px 10px", borderBottom: `1px solid ${T.edge}`, fontFamily: DISPLAY, color: i === 0 ? T.amberHi : T.ice, fontWeight: 600 }}>
                      {p.name}
                      <span style={{ display: "block", fontFamily: BODY, fontSize: 10.5, color: T.faint, fontWeight: 400 }}>{factionLine(p)}</span>
                    </td>
                    <td style={{ ...cell, fontSize: 17, color: i === 0 ? T.amberHi : T.ice }}>{p.vp}</td>
                    <td style={cell}>{fmtClock(p.totalMs)}</td>
                    <td style={cell}>{p.turns}</td>
                    <td style={cell}>{p.turns ? fmtClock(p.totalMs / p.turns) : "\u2013"}</td>
                    <td style={cell}>{p.acts.tactical + p.acts.component}</td>
                    <td style={cell}>{p.acts.strategic}</td>
                    <td style={cell}>{p.speakerRounds}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 34, flexWrap: "wrap" }}>
          <Btn tone="ghost" onClick={onMenu}>Menu</Btn>
          <Btn onClick={onArchive}>Open archive</Btn>
          <Btn tone="solid" size="lg" onClick={onNewGame} style={{ minWidth: 220 }}>New game</Btn>
        </div>
      </div>
    </div>
  );
}
/* ============================================================
   IN-GAME MENU
   ============================================================ */
function MenuModal({ open, onClose, state, dispatch, onNewGame, onEndGame, onHome, depth }) {
  const [tab, setTab] = useState("game");
  /* abandoning cannot be undone, so it asks once */
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  useEffect(() => { if (!open) setConfirmAbandon(false); }, [open]);
  const tabs = [
    { id: "game", label: "Game" },
    { id: "options", label: "Options" },
    { id: "log", label: "History" },
    { id: "help", label: "How it works" },
  ];
  const pill = (on) => ({
    padding: "0 15px", minHeight: 44, borderRadius: 8, fontFamily: BODY, fontSize: 12, fontWeight: 600,
    letterSpacing: "0.12em", textTransform: "uppercase",
    border: `1px solid ${on ? T.amber : T.edge}`,
    color: on ? T.amberHi : T.dim,
    background: on ? "rgba(201,162,75,0.12)" : "transparent",
  });

  return (
    <Modal open={open} onClose={onClose} title="Menu" width={640}>
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={pill(tab === t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === "game" && (
        <div key="game" className="ti4-in" style={{ "--d": "0ms" }}>
          <Eyebrow>Speaker</Eyebrow>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "11px 0 7px" }}>
            {state.players.map((p) => {
              const on = state.speakerId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => dispatch({ type: "SET_SPEAKER", playerId: p.id })}
                  style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "0 13px", minHeight: 44, borderRadius: 8,
                    border: `1px solid ${on ? T.amber : T.edge}`,
                    background: on ? "rgba(201,162,75,0.14)" : "rgba(0,0,0,0.3)",
                  }}
                >
                  <Sigil id={p.factionId} size={19} color={colorOf(p.colorId).hex} width={7} />
                  <span style={{ fontFamily: BODY, fontSize: 12.5, color: on ? T.amberHi : T.dim }}>{p.name}</span>
                </button>
              );
            })}
          </div>
          <div style={{ fontFamily: BODY, fontSize: 12, color: T.faint }}>Politics passes the Speaker token. Set it here if it moves any other way.</div>

          <Rule label="Leave the table" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn onClick={onHome}>Menu, keep the game</Btn>
            <Btn tone="danger" onClick={onEndGame}>End game and record it</Btn>
            {confirmAbandon ? (
              <>
                <Btn tone="danger" onClick={() => { setConfirmAbandon(false); onNewGame(); }}>
                  Yes, abandon round {state.round}
                </Btn>
                <Btn tone="ghost" onClick={() => setConfirmAbandon(false)}>Keep playing</Btn>
              </>
            ) : (
              <Btn tone="danger" onClick={() => setConfirmAbandon(true)}>Abandon and start over</Btn>
            )}
          </div>
          <div style={{ fontFamily: BODY, fontSize: 11.5, color: confirmAbandon ? T.danger : T.faint, marginTop: 10, lineHeight: 1.5 }}>
            {confirmAbandon
              ? "This ends the game in progress and cannot be undone. It is filed in the archive as unfinished first."
              : "Both routes file the game in the archive. Abandoning marks it unfinished, so it still counts toward time at the table but credits nobody with the win."}
          </div>
        </div>
      )}

      {tab === "options" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div>
              <div style={{ fontFamily: DISPLAY, fontSize: 14.5, fontWeight: 600, color: T.ice }}>Victory point limit</div>
              <div style={{ fontFamily: BODY, fontSize: 11.5, color: T.faint }}>Counters clamp here, and the end-game banner appears.</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[10, 12, 14].map((v) => (
                <button
                  key={v}
                  onClick={() => dispatch({ type: "SET_OPTION", key: "vpLimit", value: v })}
                  style={{
                    minWidth: 48, minHeight: 44, borderRadius: 7, fontFamily: MONO, fontSize: 13.5,
                    border: `1px solid ${state.options.vpLimit === v ? T.amber : T.edge}`,
                    color: state.options.vpLimit === v ? T.amberHi : T.dim,
                    background: state.options.vpLimit === v ? "rgba(201,162,75,0.14)" : "transparent",
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <Toggle label="Per-player turn timers" value={state.options.turnTimers} onChange={(v) => dispatch({ type: "SET_OPTION", key: "turnTimers", value: v })} />
          <Toggle label="Galaxy in motion" value={state.options.galaxy !== false} onChange={(v) => dispatch({ type: "SET_OPTION", key: "galaxy", value: v })} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div>
              <div style={{ fontFamily: DISPLAY, fontSize: 14.5, fontWeight: 600, color: T.ice }}>Slow-turn nudge</div>
              <div style={{ fontFamily: BODY, fontSize: 11.5, color: T.faint }}>The turn card is edged in red once a turn runs long. No popup, no interruption.</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 120, 180, 300].map((v) => (
                <button
                  key={v}
                  onClick={() => dispatch({ type: "SET_OPTION", key: "apAlertSeconds", value: v })}
                  style={{
                    minWidth: 46, minHeight: 44, borderRadius: 7, fontFamily: MONO, fontSize: 13,
                    border: `1px solid ${state.options.apAlertSeconds === v ? T.amber : T.edge}`,
                    color: state.options.apAlertSeconds === v ? T.amberHi : T.dim,
                    background: state.options.apAlertSeconds === v ? "rgba(201,162,75,0.14)" : "transparent",
                  }}
                >
                  {v === 0 ? "Off" : `${v / 60}m`}
                </button>
              ))}
            </div>
          </div>

          <Rule label="Rename players" />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {state.players.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <Sigil id={p.factionId} size={22} color={colorOf(p.colorId).hex} width={7} />
                <input
                  value={p.name}
                  onChange={(e) => dispatch({ type: "SET_PLAYER_FIELD", playerId: p.id, key: "name", value: e.target.value, undoable: false })}
                  style={{ flex: 1, background: "rgba(0,0,0,0.36)", border: `1px solid ${T.edge}`, borderRadius: 7, padding: "9px 11px", fontSize: 13, color: T.ice, outline: "none" }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "log" && (
        <div key="log" className="ti4-in" style={{ "--d": "0ms" }}>
          <div style={{ fontFamily: BODY, fontSize: 12, color: T.faint, marginBottom: 12 }}>
            {depth} step{depth === 1 ? "" : "s"} available to undo. Newest first.
          </div>
          <div className="ti4-scroll" style={{ maxHeight: 400, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {state.log.map((e) => (
              <div key={e.id} style={{ display: "flex", gap: 12, padding: "8px 8px", borderBottom: `1px solid ${T.edge}` }}>
                <span style={{ fontFamily: MONO, fontSize: 10.5, color: T.faint, flex: "none", width: 64 }}>R{e.round} {e.phase.slice(0, 4)}</span>
                <span style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim }}>{e.text}</span>
              </div>
            ))}
            {state.log.length === 0 && <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.faint }}>Nothing has happened yet.</div>}
          </div>
        </div>
      )}

      {tab === "help" && (
        <div style={{ fontFamily: BODY, fontSize: 13.5, color: T.dim, lineHeight: 1.7, display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Undo everything.</strong> The arrow in the top bar walks back any change: a misclicked strategy card, a point, a whole phase transition. Cmd or Ctrl + Z works, and shift adds redo.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Initiative 0.</strong> Naalu gets the token automatically at the end of every strategy phase. If they hand out Gift of Prescience, tap the new holder instead.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Argent Flight.</strong> Zeal puts them first in the voting order, and the agenda screen lists everyone in that order.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Politics.</strong> Playing card 3 opens the Speaker picker straight away, so the token never gets forgotten.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Passing.</strong> Pass stays locked until you have played every strategy card you hold, which is the rule people forget most.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Mecatol Rex.</strong> At the end of each status phase the app asks whether the custodians token has been taken. Once it has, the council sits every round without asking again.</p>
          <p style={{ margin: 0 }}><strong style={{ color: T.ice }}>Leaving the table.</strong> The game saves itself. Close the tab, come back, pick up where you left off.</p>
          <p style={{ margin: 0, color: T.faint, fontSize: 12 }}>Unofficial fan tool. Twilight Imperium is published by Fantasy Flight Games. Faction art and icons are theirs; everything else was made for this app.</p>
        </div>
      )}
    </Modal>
  );
}

/* Announces each new phase across the middle of the screen and gets out of
   the way. It never takes a tap: play carries on underneath it. */
const CURTAIN_SUB = {
  strategy: "Choose your strategy cards",
  action: "Take your turns in initiative order",
  status: "Score, refresh and ready",
  agenda: "The Galactic Council convenes",
};
function PhaseCurtain({ round, phase, fresh, first, alone }) {
  const { w } = useViewport();
  const at = Object.keys(PHASE_LABEL).indexOf(phase);
  const size = Math.round(clamp(w * 0.066, 31, 84));
  const line = { height: 1, width: `min(${size * 8}px, 78vw)`, background: `linear-gradient(90deg, transparent, ${T.amber}, transparent)` };
  return (
    <div
      className="ti4-curtain"
      aria-hidden="true"
      style={{
        position: "fixed", inset: 0, zIndex: 70, pointerEvents: "none", overflow: "hidden",
        display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
        /* with no journey before it the board is still there, so it needs a ground */
        background: alone ? undefined : "linear-gradient(180deg, transparent 24%, rgba(4,6,13,0.95) 38%, rgba(4,6,13,0.95) 62%, transparent 76%)",
      }}
    >
      {alone && <Horizon at={at} />}
      {/* the stars pass behind the words, not through them */}
      {alone && <div style={{ position: "absolute", left: "50%", top: "43%", width: size * 14, height: size * 6.4, transform: "translate(-50%, -50%)", background: "radial-gradient(closest-side, rgba(4,6,13,0.94) 0%, rgba(4,6,13,0.86) 45%, rgba(4,6,13,0) 100%)" }} />}
      <div className="ti4-curtain-push" style={{ position: "relative", padding: "0 20px", marginTop: alone ? "-7vh" : 0 }}>
        <Eyebrow style={{ color: T.amber, letterSpacing: "0.5em", textIndent: "0.5em", fontSize: 13 }}>{fresh ? `Round ${round} begins` : `Round ${round}`}</Eyebrow>
        <GoldTitle size={size} style={{ letterSpacing: "0.1em", textIndent: "0.1em", margin: "20px 0 22px", filter: "none" }}>{(PHASE_LABEL[phase] || "").toUpperCase()} PHASE</GoldTitle>
        <div className="ti4-curtain-line" style={{ ...line, margin: "0 auto" }} />
        <div style={{ fontFamily: BODY, fontSize: w < NARROW ? 12 : 15, letterSpacing: "0.22em", textIndent: "0.22em", textTransform: "uppercase", color: T.dim, marginTop: 20 }}>
          {phase === "action" && first ? `${first.name} opens` : CURTAIN_SUB[phase]}
        </div>
      </div>
    </div>
  );
}

/* The world the council fights over, from low orbit. The sun stands further
   along its edge with every phase, so a round is a day: dawn over strategy,
   dusk over the agenda. */
function Horizon({ at }) {
  const sun = 20 + at * 20;
  const R = "150vmax", top = "62%";
  const ring = (a, b) => `radial-gradient(circle at 50% calc(${top} + ${R}), transparent calc(${R} - ${a}px), #000 ${R}, transparent calc(${R} + ${b}px))`;
  const lit = (rx, ry, inner, c) => `radial-gradient(${rx} ${ry} at ${sun}% ${top}, ${inner}, ${c} 45%, transparent 100%)`;
  const fill = { position: "absolute", inset: 0 };
  return (
    <div className="ti4-horizon" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "72%" }}>
      <div style={{ ...fill, background: lit("max(46vw, 420px)", "50%", "rgba(226,150,72,0.30)", "rgba(120,70,44,0.10)") }} />
      <div style={{ ...fill, background: `radial-gradient(circle at 50% calc(${top} + ${R}), #03050b calc(${R} - 1px), transparent ${R})` }} />
      <div style={{ ...fill, background: lit("max(62vw, 520px)", "120%", "rgba(236,170,96,0.55)", "rgba(110,84,86,0.22)"), WebkitMaskImage: ring(46, 1), maskImage: ring(46, 1) }} />
      <div style={{ ...fill, background: lit("max(58vw, 480px)", "120%", "#fff3dc", "rgba(224,160,88,0.75)"), WebkitMaskImage: ring(2, 2), maskImage: ring(2, 2) }} />
    </div>
  );
}

/* A strategy card played: called out in its own colour, because the rest of
   the table has a decision to make about it. Like the curtain, it never
   takes a tap. */
/* Clear of the turn card, which has just changed hands and matters more. */
function CardSplash({ n, who }) {
  const s = STRATEGIES[n - 1];
  const { w } = useViewport();
  const narrow = w < NARROW;
  return (
    <div className="ti4-splash" aria-hidden="true" style={{ position: "fixed", left: 0, right: 0, top: `calc(env(safe-area-inset-top, 0px) + ${narrow ? 288 : 74}px)`, height: narrow ? 150 : 170, zIndex: 70, pointerEvents: "none", overflow: "hidden" }}>
      <div
        className="ti4-splash-band"
        style={{
          position: "absolute", inset: 0,
          background: `linear-gradient(90deg, rgba(4,6,13,0) 0%, rgba(4,6,13,0.97) 18%, ${mix(s.hex, "#04060d", 0.72)} 50%, rgba(4,6,13,0.97) 82%, rgba(4,6,13,0) 100%)`,
          borderTop: `1px solid ${hexA(s.hex, 0.8)}`, borderBottom: `1px solid ${hexA(s.hex, 0.8)}`,
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)", maskImage: "linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)",
        }}
      />
      <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: narrow ? 18 : 30, padding: "0 20px" }}>
        <StrategyMark n={n} size={narrow ? 66 : 104} color={s.hex} width={2.4} className="ti4-splash-icon"/>
        <div style={{ minWidth: 0 }}>
          <div className="ti4-splash-text" style={{ "--d": "120ms" }}><Eyebrow style={{ color: T.ice }}>{who} plays</Eyebrow></div>
          <div className="ti4-splash-text" style={{ "--d": "180ms", fontFamily: DISPLAY, fontWeight: 700, fontSize: narrow ? 27 : 46, letterSpacing: "0.05em", color: "#fff", lineHeight: 1.2}}>{s.name}</div>
          <div className="ti4-splash-text" style={{ "--d": "260ms", fontFamily: BODY, fontSize: narrow ? 12 : 14, color: T.ice, opacity: 0.85, marginTop: 4 }}>Everyone else: use the secondary?</div>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }) {
  if (!message) return null;
  return (
    <div
      className="ti4-toast"
      style={{
        position: "fixed", bottom: 26, left: "50%", zIndex: 80,
        background: `linear-gradient(180deg, ${T.hullHi}, ${T.hullSolid})`, border: `1px solid ${T.edgeUp}`, borderRadius: 9,
        padding: "11px 20px", fontFamily: BODY, fontSize: 13, color: T.ice,
        boxShadow: "0 20px 44px -14px rgba(0,0,0,0.85)", maxWidth: "80vw",
      }}
    >
      {message}
    </div>
  );
}

function VictoryBanner({ state, onEnd }) {
  const reached = state.players.filter((p) => p.vp >= state.options.vpLimit);
  if (!reached.length) return null;
  return (
    <div
      className="ti4-sheen ti4-in-fade"
      style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: 14,
        padding: "11px 16px", background: "rgba(201,162,75,0.16)",
        borderBottom: `1px solid ${T.amber}`, flex: "none",
        flexWrap: "wrap",   /* never push the button off the edge */
      }}
    >
      <span style={{ fontFamily: BODY, fontSize: 13, color: T.amberHi, fontWeight: 600, textAlign: "center", minWidth: 0 }}>
        {reached.map((p) => p.name).join(" and ")} {reached.length > 1 ? "have" : "has"} reached {state.options.vpLimit} points.
      </span>
      <Btn tone="solid" onClick={onEnd} style={{ flex: "none", minHeight: 42 }}>End game</Btn>
    </div>
  );
}
/* ============================================================
   ROOT
   ============================================================ */
export default function Extracomputer() {
  const game = useGame();
  const { state, dispatch, undo, redo, canUndo, canRedo, depth, snapshot, restore } = game;

  const [mode, setMode] = useState("home"); // home | draft | archive | game
  const [now, setNow] = useState(() => Date.now());
  const [menuOpen, setMenuOpen] = useState(false);
  const [scoresOpen, setScoresOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [resumable, setResumable] = useState(null);
  const [archive, setArchive] = useState([]);
  const [prefill, setPrefill] = useState(null);
  /* A visual preference, kept outside the game state so it never touches
     undo, the save, or the archive. Remembered on this device. */
  const [battle, setBattle] = useState(false);
  const toastTimer = useRef(null);
  const saveTimer = useRef(null);
  const archived = useRef({});
  useTouchFeedback();

  /* Moving between whole screens goes through a View Transition. */
  const go = useCallback((next, kind = "forward") => transition(() => setMode(next), kind), []);

  /* A phase or round change is a short journey, one thing at a time: what is
     on the table fades out, the title stands alone over the horizon, and the
     new phase fades in. `voyage` is where we are in it. The change itself
     happens while nothing is showing, so there is nothing to see jump. Undo
     and redo stay quiet: they are corrections, not news. */
  const [voyage, setVoyage] = useState(null);        // { step: out | hold | in, whole }
  const pending = useRef(null);
  const voyageTimer = useRef(null);
  const arrive = useCallback(() => {
    clearTimeout(voyageTimer.current);
    setVoyage((v) => (v ? { ...v, step: "in" } : v));
    voyageTimer.current = setTimeout(() => setVoyage(null), VOYAGE.in + 60);
  }, []);
  const depart = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    clearTimeout(voyageTimer.current);
    p.update();
    setVoyage({ step: "hold", whole: p.whole });
    voyageTimer.current = setTimeout(arrive, VOYAGE.hold);
  }, [arrive]);
  const travel = useCallback((update, whole = false) => {
    if (pending.current) return;                     // a second tap on the same button
    jump();
    if (!CAN_TRAVEL || reducedMotion()) { update(); return; }
    pending.current = { update, whole };
    setVoyage({ step: "out", whole });
    clearTimeout(voyageTimer.current);
    voyageTimer.current = setTimeout(depart, VOYAGE.out);
  }, [depart]);
  /* called off before it left: put the table back */
  const callOff = useCallback(() => {
    if (!pending.current) return false;
    pending.current = null;
    arrive();
    return true;
  }, [arrive]);
  const skipTitle = () => { setCurtain(null); arrive(); };
  const veil = (mine) => (!voyage || voyage.whole !== mine ? null : {
    opacity: voyage.step === "in" ? 1 : 0,
    transition: voyage.step === "hold" ? "none" : `opacity ${VOYAGE[voyage.step]}ms cubic-bezier(.4,0,.5,1)`,
    pointerEvents: voyage.step === "in" ? undefined : "none",
  });

  const liveState = useRef(state);
  liveState.current = state;
  const [splash, setSplash] = useState(null);
  const splashTimer = useRef(null);
  const [pulse, setPulse] = useState(null);
  const vdispatch = useCallback((action) => {
    if (PHASE_ACTIONS.has(action.type)) {
      setSplash(null);
      if (action.type === "END_GAME") { callOff(); jump(); transition(() => dispatch(action), "forward"); }
      else travel(() => dispatch(action));
      return;
    }
    depart();                                        // anything else waits its turn behind it
    if (action.type === "TAKE_ACTION" && action.cardN) {
      const st = liveState.current;
      const who = initiativeOrder(st)[st.activeIndex];
      setPulse({ id: Date.now() + Math.random(), color: STRATEGIES[action.cardN - 1].hex });
      /* Politics opens the Speaker picker, which says as much by itself */
      if (who && action.cardN !== 3) {
        setSplash({ id: Date.now(), n: action.cardN, who: who.name });
        clearTimeout(splashTimer.current);
        splashTimer.current = setTimeout(() => setSplash(null), 2150);
      }
    }
    dispatch(action);
  }, [dispatch, travel, depart, callOff]);
  const [curtain, setCurtain] = useState(null);
  const lastPhase = useRef(null);
  useEffect(() => {
    const key = `${state.stage}|${state.round}|${state.phase}`;
    const prev = lastPhase.current;
    lastPhase.current = key;
    if (!prev || prev === key) return;
    /* an undone phase change takes its announcement with it */
    if (steppingBack() || state.stage !== "playing" || mode !== "game") { setCurtain(null); clearTimeout(voyageTimer.current); setVoyage(null); return; }
    const prevRound = Number(prev.split("|")[1]);
    setCurtain({ id: key + Date.now(), round: state.round, phase: state.phase, fresh: state.round !== prevRound || !prev.startsWith("playing"), alone: CAN_TRAVEL && !reducedMotion() });
    const t = setTimeout(() => setCurtain(null), 2800);
    return () => clearTimeout(t);
  }, [state.stage, state.round, state.phase, mode]);

  const say = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  /* clocks tick outside game state, so undo stays clean */
  useEffect(() => {
    if (state.stage !== "playing" || state.pausedAt || mode !== "game") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [state.stage, state.pausedAt, mode]);

  const clock = useMemo(() => {
    const ref = state.pausedAt || now;
    return {
      game: state.gameStartedAt ? Math.max(0, (state.endedAt || ref) - state.gameStartedAt - state.pausedAccumMs) : 0,
      turn: state.turnStartedAt ? Math.max(0, ref - state.turnStartedAt) : 0,
    };
  }, [now, state.pausedAt, state.gameStartedAt, state.pausedAccumMs, state.turnStartedAt, state.endedAt]);

  /* look for an unfinished game and load the archive once */
  useEffect(() => {
    let alive = true;
    loadSession().then((s) => {
      if (alive && s && s.present && s.present.stage === "playing") setResumable(s);
    });
    loadArchive().then((a) => { if (alive) setArchive(a); });
    (async () => {
      try {
        const r = window.storage && (await window.storage.get("ti4:battle:v1"));
        if (alive && r && r.value === "1") setBattle(true);
      } catch (e) { /* off by default */ }
    })();
    return () => { alive = false; };
  }, []);

  /* autosave the live game */
  useEffect(() => {
    if (state.stage !== "playing") return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveSession(snapshot), 700);
    return () => clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  /* a finished game is written to the archive exactly once */
  useEffect(() => {
    if (state.stage !== "ended" || !state.gameId) return;
    if (archived.current[state.gameId]) return;
    archived.current[state.gameId] = true;
    appendArchive(toArchiveRecord(state, elapsedOf(state), true)).then(setArchive);
    clearSession();
    setResumable(null);
  }, [state]);

  /* Starting a new game replaces whatever was in progress, so file the old
     one first — both the live game and any unfinished session still sitting
     in storage from last time. Marked unfinished: it counts toward time at
     the table but credits nobody with a win. */
  const archiveInProgress = useCallback(async () => {
    const candidates = [state, resumable && resumable.present].filter(Boolean);
    let wrote = false;
    for (const st of candidates) {
      if (!worthArchiving(st) || archived.current[st.gameId]) continue;
      archived.current[st.gameId] = true;
      await appendArchive(toArchiveRecord(st, elapsedOf(st), false)).then(setArchive);
      wrote = true;
    }
    await clearSession();
    setResumable(null);
    return wrote;
  }, [state, resumable]);

  /* A scored point sends a shockwave out from the core in that
     player's colour. Undoing a point does not fire one; redoing does. */
  const lastVp = useRef(null);
  useEffect(() => {
    const next = {};
    let scorer = null;
    state.players.forEach((p) => {
      next[p.id] = p.vp;
      if (lastVp.current && lastVp.current[p.id] !== undefined && p.vp > lastVp.current[p.id]) scorer = p;
    });
    const first = !lastVp.current;
    lastVp.current = next;
    if (scorer && !first && state.stage === "playing") {
      setPulse({ id: Date.now() + Math.random(), color: colorOf(scorer.colorId).hex });
    }
  }, [state.players, state.stage]);

  /* The throne taken: the whole sky rings with the winner's colour. */
  useEffect(() => {
    if (state.stage !== "ended") return;
    const w = standings(state)[0];
    if (!w) return;
    const hex = colorOf(w.colorId).hex;
    const ts = [300, 900, 1500, 2300].map((ms, i) => setTimeout(() => setPulse({ id: `end-${i}-${Date.now()}`, color: i % 2 ? T.amberHi : hex }), ms));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stage]);

  /* Keep the iPad awake while a game is live. Six hours of TI4 with the
     screen dropping out every two minutes is its own kind of misery.
     Silently a no-op where the browser will not grant it. */
  useEffect(() => {
    if (mode !== "game" || state.stage !== "playing") return;
    let lock = null;
    let dead = false;
    const acquire = async () => {
      try {
        if (navigator.wakeLock && document.visibilityState === "visible") {
          const l = await navigator.wakeLock.request("screen");
          if (dead) { l.release(); return; }
          lock = l;
        }
      } catch (e) { /* not permitted here, carry on */ }
    };
    acquire();
    const onVis = () => { if (document.visibilityState === "visible") acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      dead = true;
      document.removeEventListener("visibilitychange", onVis);
      if (lock) { try { lock.release(); } catch (e) {} }
    };
  }, [mode, state.stage]);

  const doUndo = useCallback(() => { if (callOff()) return; Stage.back = Date.now(); setSplash(null); const l = undo(); if (l) say(`Undone — ${l}`); }, [undo, say, callOff]);
  const doRedo = useCallback(() => { Stage.back = Date.now(); setSplash(null); const l = redo(); if (l) say(`Redone — ${l}`); }, [redo, say]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doUndo, doRedo]);

  const toggleBattle = useCallback(() => {
    setBattle((b) => {
      const next = !b;
      try { if (window.storage) window.storage.set("ti4:battle:v1", next ? "1" : "0"); } catch (e) {}
      return next;
    });
  }, []);

  const goHome = () => transition(() => { setMenuOpen(false); setMode("home"); }, "back");

  /* The archiving is awaited first, so the transition only wraps the
     synchronous swap of screens. */
  const abandon = async () => {
    setMenuOpen(false);
    const wrote = await archiveInProgress();
    transition(() => {
      setPrefill(null);
      dispatch({ type: "RESET" });
      setMode("home");
    }, "back");
    if (wrote) say("Unfinished game filed in the archive");
  };

  const startFresh = async () => {
    const wrote = await archiveInProgress();
    transition(() => {
      setPrefill(null);
      dispatch({ type: "RESET" });
      setMode("game");
    }, "forward");
    if (wrote) say("Previous game filed in the archive");
  };

  const startFromDraft = async (players) => {
    const wrote = await archiveInProgress();
    transition(() => {
      setPrefill(players);
      dispatch({ type: "RESET" });
      setMode("game");
    }, "forward");
    if (wrote) say("Previous game filed in the archive");
  };

  const resume = () => { jump(); transition(() => { restore(resumable); setResumable(null); setMode("game"); }, "forward"); };

  const galaxyOn = state.options.galaxy !== false;

  const shell = {
    position: "fixed", inset: 0, display: "flex", flexDirection: "column",
    background: T.void, color: T.ice, fontFamily: BODY, overflow: "hidden",
  };

  let body = null;

  if (mode === "home") {
    body = (
      <Home
        resumable={resumable}
        archiveCount={archive.length}
        onResume={resume}
        onNewGame={startFresh}
        onDraft={() => go("draft")}
        onArchive={() => go("archive")}
      />
    );
  } else if (mode === "draft") {
    body = (
      <Draft onExit={goHome} onUseFactions={startFromDraft} />
    );
  } else if (mode === "archive") {
    body = <Archive archive={archive} onBack={goHome} onClear={() => { clearArchive(); setArchive([]); }} />;
  } else if (state.stage === "setup") {
    body = (
      <Setup
        prefill={prefill}
        onExit={goHome}
        onStart={(cfg) => travel(() => { setPrefill(null); dispatch({ type: "START_GAME", ...cfg }); }, true)}
      />
    );
  } else if (state.stage === "ended") {
    body = (
      <Summary
        state={state}
        clock={clock}
        onMenu={goHome}
        onArchive={() => go("archive")}
        onNewGame={startFresh}
      />
    );
  } else {
    body = (
      <>
        <TopBar
          state={state}
          dispatch={vdispatch}
          clock={clock}
          onUndo={doUndo}
          onRedo={doRedo}
          canUndo={canUndo}
          canRedo={canRedo}
          onMenu={() => setMenuOpen(true)}
          onScores={() => setScoresOpen(true)}
          battle={battle}
          onToggleBattle={toggleBattle}
        />

        <VictoryBanner state={state} onEnd={() => vdispatch({ type: "END_GAME" })} />

        {state.pausedAt && (
          <div style={{ padding: "9px 16px", textAlign: "center", background: "rgba(201,162,75,0.07)", borderBottom: `1px solid ${T.edge}`, flex: "none" }}>
            <span style={{ fontFamily: BODY, fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: T.dim }}>
              Paused — tap the clock to resume
            </span>
          </div>
        )}

        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative", zIndex: 2 }}>
          <div key={state.phase + state.round} className="ti4-phase" style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, ...veil(false) }}>
            {state.phase === "strategy" && <StrategyPhase state={state} dispatch={vdispatch} />}
            {state.phase === "action" && <ActionPhase state={state} dispatch={vdispatch} clock={clock} />}
            {state.phase === "status" && <StatusPhase state={state} dispatch={vdispatch} />}
            {state.phase === "agenda" && state.agenda && <AgendaPhase state={state} dispatch={vdispatch} />}
          </div>
          {voyage && voyage.step === "hold" && <div onPointerDown={skipTitle} style={{ position: "absolute", inset: 0, pointerEvents: "auto" }} />}
        </div>

        <ScoresPanel
          open={scoresOpen}
          onClose={() => setScoresOpen(false)}
          state={state}
          dispatch={vdispatch}
          onEnd={() => { setScoresOpen(false); vdispatch({ type: "END_GAME" }); }}
        />
        <MenuModal
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          state={state}
          dispatch={vdispatch}
          depth={depth}
          onHome={goHome}
          onNewGame={abandon}
          onEndGame={() => { setMenuOpen(false); vdispatch({ type: "END_GAME" }); }}
        />
      </>
    );
  }

  return (
    <div className="ti4-root" style={shell}>
      <GlobalStyle />
      <Galaxy
        moving={galaxyOn}
        intensity={mode === "game" && state.stage !== "setup" ? roundHeat(state.round) : 0}
        pulse={pulse}
        slow={!!state.pausedAt}
        battle={battle && mode === "game" && state.stage === "playing"}
      />
      {/* One named layer for View Transitions, so the galaxy behind it stays
          live while screens trade places. */}
      <div
        key={mode === "game" ? `game-${state.stage}` : mode}
        className={VT_SUPPORTED ? undefined : "ti4-screen-in"}
        style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative", viewTransitionName: "screen", ...veil(true) }}
      >
        {body}
      </div>
      {curtain && <PhaseCurtain key={curtain.id} {...curtain} players={state.players} first={initiativeOrder(state)[0]} />}
      {splash && <CardSplash key={splash.id} n={splash.n} who={splash.who} />}
      <Toast message={toast} />
    </div>
  );
}
