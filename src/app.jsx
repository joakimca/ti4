import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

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
  dim: "#8b93a7",
  faint: "#5c6478",
  amber: "#c9a24b",
  amberHi: "#e9d191",
  amberLo: "#8a6d2e",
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
/* Faction sigils. One path each, filled with the even-odd rule, so a nested
   subpath cuts a hole and a third one inside it fills back in. They must be
   one <path>: even-odd works within a path, not across sibling elements. */
const SIGILS = {
  arborec: <path d="M12 50a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM10 39a25 25 0 1 0 50 0a25 25 0 1 0 -50 0ZM35 57a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z" />,
  letnev: <path d="M50 2 54.2 39.8 72.1 13.1 86.9 27.9 60.2 45.8 98 50 60.2 54.2 86.9 72.1 72.1 86.9 54.2 60.2 50 98 45.8 60.2 27.9 86.9 13.1 72.1 39.8 54.2 2 50 39.8 45.8 13.1 27.9 27.9 13.1 45.8 39.8Z" />,
  saar: <path d="M4 50a46 46 0 1 0 92 0a46 46 0 1 0 -92 0ZM11 50a39 39 0 1 0 78 0a39 39 0 1 0 -78 0ZM 50 18 C 62 18 70 26 70 38 C 70 44 66 48 60 48 C 56 48 53 45 53 41 C 56 44 61 43 63 39 C 66 33 60 26 50 26ZM 82 50 C 82 62 74 70 62 70 C 56 70 52 66 52 60 C 52 56 55 53 59 53 C 56 56 57 61 61 63 C 67 66 74 60 74 50ZM 50 82 C 38 82 30 74 30 62 C 30 56 34 52 40 52 C 44 52 47 55 47 59 C 44 56 39 57 37 61 C 34 67 40 74 50 74ZM 18 50 C 18 38 26 30 38 30 C 44 30 48 34 48 40 C 48 44 45 47 41 47 C 44 44 43 39 39 37 C 33 34 26 40 26 50ZM43 50a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z" />,
  muaat: <path d="M45 9 C42.6 9.5 41.4 14.1 41.7 15 C42 15.8 45.8 13.4 46.9 14.2 C47.9 15 50.9 14.9 48 19.8 C45.1 24.8 33.1 37.6 29.5 44 C25.8 50.3 25.7 53.5 25.9 57.8 C26 62 27.4 64.8 30.4 69.5 C33.4 74.2 40 82.4 44 86 C48.1 89.6 49.8 93.9 54.5 91 C59.3 88.1 69 74.3 72.3 68.6 C75.5 62.8 75.3 60.8 74.1 56.5 C73 52.2 67 48.6 65.4 42.7 C63.8 36.9 66.1 26.5 64.6 21.4 C63 16.3 59.2 14 56 12 C52.7 9.9 47.4 8.5 45 9ZM54 40 C61 51 67 62 67 71 C67 81 59 88 50 88 C41 88 34 82 34 73 C34 64 43 54 50 46 C52 44 54 42 54 40 Z" />,
  hacan: <path d="M50 61.6 44.8 62.9 39.8 66.6 37.2 71.2 36.9 75.8 39.1 82.6 42.5 86.1 48.2 88.4 52.2 88.4 57.9 86.1 61.4 82.6 63.6 76.9 63.6 73.1 61.3 67.4 57.9 63.8 53.9 61.9ZM58.3 50.3 56.8 52 56.3 54.4 57.6 58.5 60.7 62.4 67.4 66.2 74.5 80.3 77 88.4 78 83.7 77.9 78.1 72.7 63.2 68.8 56.7 65.3 52.9 60.5 50.3ZM9 48.2 11.9 51.9 16.8 55.3 23.6 58.3 29.5 59.7 43.3 60.6 50.4 58.3 53.5 55.1 52.3 50.9 49.2 49.3 42.3 49.8 36.4 53.3 27.8 53.7 20.1 52.7ZM75.6 29 69.7 31.6 67.3 33.8 64.6 38.6 64.2 43.3 66.2 49.6 69.5 53.6 73.8 55.8 79.4 56.2 85.3 54 88.3 50.8 90.5 46.5 91 40.5 90.1 37.5 88.2 34.8 84.3 30.7 79.5 28.9ZM35.3 21.6 29.6 23.8 24.8 27.9 22.9 31.8 22.5 34.8 24.3 42 26.9 45.7 32.3 48.8 38.1 49.3 42.3 47.9 46.7 44.4 48.9 40.8 49.7 33.6 48.5 30.2 43.8 24.2 40 22ZM80.5 11.6 71.5 14.7 65.7 18.2 56.4 28.6 53.8 32.7 51.1 40.4 51.3 44.7 54.1 49.1 57.9 47.9 61.5 42.5 63.1 36.8 62.8 29.9 71.5 19.3Z" />,
  sol: <path d="M32 46a30 30 0 1 0 60 0a30 30 0 1 0 -60 0ZM16 59a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z" />,
  creuss: <path d="M33 25a17 17 0 1 0 34 0a17 17 0 1 0 -34 0ZM45 21a11 11 0 1 0 22 0a11 11 0 1 0 -22 0ZM54.7 62.5a17 17 0 1 0 34 0a17 17 0 1 0 -34 0ZM61.1 69.7a11 11 0 1 0 22 0a11 11 0 1 0 -22 0ZM11.3 62.5a17 17 0 1 0 34 0a17 17 0 1 0 -34 0ZM10.9 59.3a11 11 0 1 0 22 0a11 11 0 1 0 -22 0ZM43 50a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z" />,
  l1z1x: <path d="M28 16 68 16 68 30 88 30 88 44 68 44 68 82 28 82 28 70 12 70 12 58 28 58ZM37 23 45 23 45 75 37 75ZM54 34 78 34 78 41 62 41 62 76 54 76Z" />,
  mentak: <path d="M50 10 89 80 11 80ZM50 28 77 73 23 73ZM 50 46 59 72 41 72ZM 58.7 61 31.6 55.8 40.6 40.2ZM 41.3 61 59.4 40.2 68.4 55.8Z" />,
  naalu: <path d="M18 10 C10 22 6 36 6 50 C6 64 10 78 18 90 C22 76 26 70 34 66 L66 66 C74 70 78 76 82 90 C90 78 94 64 94 50 C94 36 90 22 82 10 C78 24 74 30 66 34 L34 34 C26 30 22 24 18 10 ZM32 50 C38 42 44 39 50 39 C56 39 62 42 68 50 C62 58 56 61 50 61 C44 61 38 58 32 50 Z" />,
  nekro: <path d="M51.4 9 41 17.3 30.5 14.5 23.8 18.9 23 23 28.7 24.9 31.5 29.4 30.3 40.3 34.9 45.8 27.7 46.6 31.5 52.4 26.3 58.3 9.9 63.2 21.3 69.2 39.4 69 44.1 79.6 44.7 91 50.1 82.2 53.7 66.1 83.4 71.6 90.1 60.7 81.2 51.1 80.6 38.9 74.6 33 70.8 33.3 71.6 38.9 68.3 43.3 56.3 43.9 52.3 47.1 61.6 18.3Z" />,
  norr: <path d="M42 4 58 4 58 42 88 42 88 58 58 58 58 96 42 96 42 58 12 58 12 42 42 42ZM43 50a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM 64.1 30.2 69.8 35.9 76.9 28.8 91 23.1 79 25.3 79 21 74.7 21 76.9 9 71.2 23.1ZM 69.8 64.1 64.1 69.8 71.2 76.9 76.9 91 74.7 79 79 79 79 74.7 91 76.9 76.9 71.2ZM 35.9 69.8 30.2 64.1 23.1 71.2 9 76.9 21 74.7 21 79 25.3 79 23.1 91 28.8 76.9ZM 30.2 35.9 35.9 30.2 28.8 23.1 23.1 9 25.3 21 21 21 21 25.3 9 23.1 23.1 28.8Z" />,
  jolnar: <path d="M4 50a27 27 0 1 0 54 0a27 27 0 1 0 -54 0ZM42 50a27 27 0 1 0 54 0a27 27 0 1 0 -54 0ZM31 50a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z" />,
  winnu: <path d="M50 12 55.7 36.1 76.9 23.1 63.9 44.3 88 50 63.9 55.7 76.9 76.9 55.7 63.9 50 88 44.3 63.9 23.1 76.9 36.1 55.7 12 50 36.1 44.3 23.1 23.1 44.3 36.1ZM43 9a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM78.5 29.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM78.5 70.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM43 91a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM7.5 70.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM7.5 29.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM50 29 53.1 42.6 64.8 35.2 57.4 46.9 71 50 57.4 53.1 64.8 64.8 53.1 57.4 50 71 46.9 57.4 35.2 64.8 42.6 53.1 29 50 42.6 46.9 35.2 35.2 46.9 42.6Z" />,
  xxcha: <path d="M50 8 C60 8 68 20 70 36 L96 50 L70 64 C68 80 60 92 50 92 C40 92 32 80 30 64 L4 50 L30 36 C32 20 40 8 50 8 ZM50 26 C56 32 59 40 59 50 C59 60 56 68 50 74 C44 68 41 60 41 50 C41 40 44 32 50 26 Z" />,
  yin: <path d="M16.5 62.3 C16 65.3 15.8 65 20.4 69.2 C25 73.5 38 84.4 44.2 87.7 C50.4 90.9 56.8 90.1 57.6 88.7 C58.5 87.4 49.3 82.9 49.2 79.7 C49.2 76.5 59.2 71.7 57.5 69.6 C55.9 67.5 42.6 67.2 39.2 67.2 C35.7 67.3 39.5 72.7 36.8 69.9 C34.1 67.2 26.5 52.3 23.1 51 C19.7 49.7 17 59.2 16.5 62.3ZM45.1 11.4 C43.9 12.6 52.7 17.9 52.3 21.8 C51.8 25.8 40.8 33.6 42.5 35 C44.3 36.4 56.9 27.9 62.8 30.4 C68.7 32.9 74.2 47.8 77.9 49.7 C81.7 51.6 84.6 39.1 85.3 41.9 C85.9 44.7 82.9 64.1 81.7 66.7 C80.5 69.2 79.8 53.5 78.1 57.2 C76.4 61 70.8 84.7 71.3 89.3 C71.8 93.9 80 84.9 80.9 85 C81.9 85 75.5 91.5 77.1 89.5 C78.8 87.6 88.9 80.7 91 73.2 C93.1 65.7 95.2 54.3 89.9 44.5 C84.6 34.8 66.7 20.3 59.2 14.8 C51.8 9.3 46.3 10.3 45.1 11.4ZM30.3 10.5 C29.5 8.9 24 12 20.7 15.3 C17.4 18.6 12.4 25.4 10.4 30.3 C8.5 35.2 8.3 39.6 9 44.9 C9.7 50.2 12.5 61.9 14.6 62.2 C16.8 62.4 20.9 50.5 21.7 46.3 C22.5 42.1 19.2 37.5 19.6 37.2 C20 37 22.5 44.2 24.2 44.8 C25.9 45.4 29.5 44 29.7 40.6 C29.8 37.3 25.1 29.6 25.2 24.6 C25.3 19.5 31 12 30.3 10.5ZM50 36a9 13 0 1 0 .1 0Z" />,
  yssaril: <path d="M50 4 77 12.8 93.7 35.8 93.7 64.2 77 87.2 50 96 23 87.2 6.3 64.2 6.3 35.8 23 12.8ZM50 10 59.4 37.1 88 37.6 65.2 54.9 73.5 82.4 50 66 26.5 82.4 34.8 54.9 12 37.6 40.6 37.1ZM40 50a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z" />,
  argent: <path d="M41.7 73.2 40.1 83.8 52.6 91 50 73.7 49.3 73.2ZM51.1 62.6 71 79.7 90.9 73.5 57.6 59.4ZM37.9 57.3 13.1 66.3 9.1 87.3 38.3 63.9ZM34 44.3 25.6 37.3 13.6 44.1 13.3 45 29.6 50.6ZM72.5 34.5 71 35 58.7 44.6 62.7 52.2 72.8 48.6ZM37.9 9 43 44.9 49.3 48.5 53.6 22.8Z" />,
  empyrean: <path d="M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0ZM16 34 84 34 50 88ZM26 38 74 38 50 76ZM37 50a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z" />,
  mahact: <path d="M91 32.7 78.5 45 78.8 77.1 90.8 65.7ZM9.2 32.5 9 66.2 20.1 76.9 19.4 43ZM28.6 16.3 28.6 64.9 45.5 83.9 45.5 70.3 37.9 59.1 45.5 48 45.5 33.5ZM71.4 16.1 54 33.3 54 47.7 61.8 58.5 54 71.3 54 83.4 71.6 64.5Z" />,
  naazrokha: <path d="M42 12 58 12 82 88 66 88 50 38 34 88 18 88ZM59 28a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z" />,
  nomad: <path d="M22 50a28 28 0 1 0 56 0a28 28 0 1 0 -56 0ZM26 50a24 24 0 1 0 48 0a24 24 0 1 0 -48 0ZM33 50a17 17 0 1 0 34 0a17 17 0 1 0 -34 0ZM44 16a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM67 25a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM78 55a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM48 87a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM7 58a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z" />,
  titans: <path d="M4 50a46 46 0 1 0 92 0a46 46 0 1 0 -92 0ZM12 50a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM17 50a33 33 0 1 0 66 0a33 33 0 1 0 -66 0ZM24 50a26 26 0 1 0 52 0a26 26 0 1 0 -52 0ZM41 0 59 0 59 25 41 25ZM41 75 59 75 59 100 41 100ZM26 50a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z" />,
  vuilraith: <path d="M42 4.7 56.5 20.7 76.4 12.3 75.3 33.9 95.3 42 79.3 56.5 87.7 76.4 66.1 75.3 58 95.3 43.5 79.3 23.6 87.7 24.7 66.1 4.7 58 20.7 43.5 12.3 23.6 33.9 24.7ZM21 54a23 23 0 1 0 46 0a23 23 0 1 0 -46 0ZM55 40a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z" />,
  keleres: <path d="M16 48a34 34 0 1 0 68 0a34 34 0 1 0 -68 0ZM30 48a20 20 0 1 0 40 0a20 20 0 1 0 -40 0ZM40 48a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM44 4 56 4 54 26 46 26ZM43 74 57 74 53 96 47 96Z" />,
  crimson: <path d="M 12 34 C 14 14 30 4 42 18 C 48 25 52 26 58 20 C 68 10 80 8 88 18 C 82 32 70 46 56 46 C 46 46 40 36 32 40 C 24 44 16 44 12 34ZM 88 66 C 86 86 70 96 58 82 C 52 75 48 74 42 80 C 32 90 20 92 12 82 C 18 68 30 54 44 54 C 54 54 60 64 68 60 C 76 56 84 56 88 66ZM75 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM11 88a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z" />,
  deepwrought: <path d="M49.7 46.6 44.6 49.6 44.6 50.8 46.9 50.4 46.8 52.9 43.4 54.2 43 88 44.6 89.5 52.3 90 55.2 89.5 56.5 87.1 56.1 54.2 54.2 48.3ZM51 33.8 48 36.8 47.7 39 48.1 41 49.4 42.5 51.8 43.8 54.2 43.8 55.7 42.9 57.7 40.4 58 39.1 57.9 36.5 55.2 34ZM37.4 10.3 23 18.9 24.3 20.8 21.5 20.3 16.8 25.2 10.3 39 9 53.6 12.3 65.6 19.2 76 29.4 84.5 38.4 87.5 39.3 16.5ZM60.7 10 59.7 86 62.1 88.1 74.4 81.9 84.5 71.1 89.7 59.9 91 47.5 88.7 35 80.7 22 71.1 14.3Z" />,
  firmament: <path d="M16 50a34 34 0 1 0 68 0a34 34 0 1 0 -68 0ZM35 24a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM53.4 31.6a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM61 50a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM53.4 68.4a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM35 76a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM16.6 68.4a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM9 50a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM16.6 31.6a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM35 50a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z" />,
  lastbastion: <path d="M67.6 6.4 75.2 24.3 93.3 31.6 86 49.7 93.6 67.6 75.7 75.2 68.4 93.3 50.3 86 32.4 93.6 24.8 75.7 6.7 68.4 14 50.3 6.4 32.4 24.3 24.8 31.6 6.7 49.7 14ZM6 20 20 6 94 80 80 94ZM49 36a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM57 33a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM21 64a15 15 0 1 0 30 0a15 15 0 1 0 -30 0ZM23 67a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z" />,
  ralnel: <path d="M50 8 64 36 50 58 36 36ZM22 44 36 40 50 70 64 40 78 44 50 94Z" />,
};

/* `width` is accepted and ignored: the sigils are filled silhouettes now, not
   strokes, and call sites still pass the old stroke weight. */
function Sigil({ id, size = 40, color = "currentColor", width, style }) {
  const glyph = SIGILS[id];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ display: "block", flex: "none", ...style }} aria-hidden="true">
      <g fill={color} fillRule="evenodd" stroke="none">
        {glyph || <circle cx="50" cy="50" r="30" />}
      </g>
    </svg>
  );
}

/* ============================================================
   CREST
   The sigil set into a hex badge, in the board's own tile shape.
   The fill is the faction's house colour, the rim is the player's
   plastic, so a crest says who AND what at a glance. A plain Sigil
   is still the right call anywhere small or dense; the crest is for
   the places the eye actually lands.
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
const CREST_SIGIL = 0.56; // sigil scale; tools/sigilfit.py proves it fits

function Crest({ factionId, color, size = 56, state, dim, style }) {
  const f = factionOf(factionId);
  const house = (f && f.c) || "#2a3a52";
  const rim = color || T.amber;
  const gid = `crest-${factionId || "x"}`;
  const plate = HEX_PTS(CREST_PLATE);
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{ display: "block", flex: "none", opacity: dim ? 0.45 : 1, overflow: "visible", ...style }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gid} cx="50%" cy="32%" r="74%">
          <stop offset="0%" stopColor={house} stopOpacity="0.95" />
          <stop offset="56%" stopColor={house} stopOpacity="0.46" />
          <stop offset="100%" stopColor="#05080f" stopOpacity="0.96" />
        </radialGradient>
      </defs>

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
          points={HEX_PTS(CREST_RING)}
          fill="none" stroke={T.amber} strokeWidth="2.5" strokeLinejoin="round"
          strokeDasharray="7 6" opacity="0.7"
        />
      )}

      <polygon points={plate} fill={`url(#${gid})`} />
      {/* rim, in the player's plastic */}
      <polygon points={plate} fill="none" stroke={rim} strokeWidth="3.5" strokeLinejoin="round" opacity="0.9" />
      {/* a light catching the top edge, so the plate reads as material */}
      <polyline
        points={plate.split(" ").slice(0, 3).join(" ")}
        fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.18"
      />

      <g
        transform={`translate(50 50) scale(${CREST_SIGIL}) translate(-50 -50)`}
        fill={T.ice}
        fillRule="evenodd"
        stroke="none"
        opacity="0.96"
      >
        {SIGILS[factionId] || <circle cx="50" cy="50" r="30" />}
      </g>
    </svg>
  );
}

/* ---------- helpers ---------- */
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
/* Vertical centre of the card, as a percentage of the ring's inner box.
   Below halfway, because the seats now live on the upper arc. */
const CARD_CY = 58;
function seatScale(ringW, n) {
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  if (n <= 1) return 1;
  return clamp(iw / (n - 1) / (CHIP_W + 6), SEAT_MIN_SCALE, 1);
}

/* Below that floor the chips would overlap, so the ring is dropped
   altogether and the turn-order strip carries the round on its own. */
function ringFits(ringW, n) {
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  if (n <= 1) return true;
  return iw / (n - 1) >= CHIP_W * seatScale(ringW, n);
}

/* How much card fits inside the ring without touching a seat.
   The binding seat is usually a diagonal one, not the top or bottom,
   so this walks every seat rather than guessing from the radius:
   a seat clears if it is far enough sideways OR far enough vertically. */
const CHIP_HALF_H = CHIP_H / 2;
const CARD_TIERS = [
  { mode: "centre", sigil: 76, faction: true, timer: 25, total: true, pad: 20, h: 225 },
  { mode: "centre", sigil: 56, faction: true, timer: 22, total: true, pad: 16, h: 170 },
  { mode: "centre", sigil: 46, faction: false, timer: 20, total: true, pad: 14, h: 132 },
  { mode: "centre", sigil: 36, faction: false, timer: 18, total: false, pad: 12, h: 104 },
];
const BANNER_TIER = { mode: "banner", sigil: 34, faction: false, timer: 20, total: true, pad: 10, h: 0 };

function cardWidthFor(ringW) {
  return Math.min(310, Math.max(40, ringW - 2 * SEAT_PAD_X) * 0.46);
}

function centreCardLayout(ringW, ringH, seats) {
  const iw = Math.max(40, ringW - 2 * SEAT_PAD_X);
  const ih = Math.max(40, ringH - SEAT_PAD_TOP - SEAT_PAD_BOTTOM);
  const cw = cardWidthFor(ringW);
  const n = Math.max(3, seats || 6);
  if (!ringFits(ringW, n)) return BANNER_TIER;
  const sc = seatScale(ringW, n);
  /* the card sits below the seats, in the half of the ring they vacated */
  let hMax = 2 * ((100 - CARD_CY) / 100) * ih - 8;
  for (const slot of seatSlots(n)) {
    const dx = Math.abs(slot.x - 50) / 100 * iw;
    const dy = Math.abs(slot.y - CARD_CY) / 100 * ih;
    if (dx >= (CHIP_W * sc) / 2 + cw / 2 + 4) continue;
    hMax = Math.min(hMax, 2 * (dy - CHIP_HALF_H * sc - 6));
  }
  for (const tier of CARD_TIERS) if (hMax >= tier.h) return tier;
  /* Nothing fits inside the ring. Move the active player to a bar
     under it rather than letting the card sit on top of the seats. */
  return BANNER_TIER;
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

function Galaxy({ moving = true, intensity = 0, pulse = null, slow = false, battle = false }) {
  const ref = useRef(null);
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
    let cold = null, hot = null;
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

    function buildLayer(blobs) {
      const size = Math.ceil(R * 2.2);
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const o = off.getContext("2d");
      if (!o) return off;
      const c = size / 2;
      blobs.forEach(([dx, dy, r, rgb, alpha]) => {
        const x = c + R * dx, y = c + R * dy, rr = R * r;
        const g = o.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(${rgb},${alpha})`);
        g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.42})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        o.fillStyle = g;
        o.beginPath();
        o.arc(x, y, rr, 0, Math.PI * 2);
        o.fill();
      });
      return off;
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
          size: rnd(0.5, 1.5) + (Math.random() < 0.05 ? 1.1 : 0),
          base: rnd(0.16, 0.55) + core * 0.35,
          tw: rnd(0, Math.PI * 2),
          tws: rnd(0.4, 1.4),
          warm: Math.random() < 0.28,
          ember: Math.random() < 0.07,
        });
      }
      fights = [];
      waves = [];

      cold = buildLayer([
        [0, 0, 0.42, "201,162,75", 0.16],
        [-0.34, -0.26, 0.55, "96,64,140", 0.15],
        [0.38, 0.3, 0.5, "28,104,120", 0.13],
        [0.2, -0.44, 0.4, "150,60,70", 0.07],
      ]);
      hot = buildLayer([
        [0, 0, 0.46, "214,120,52", 0.2],
        [0, 0, 0.2, "236,186,96", 0.16],
        [-0.3, 0.24, 0.5, "150,44,52", 0.13],
        [0.36, -0.3, 0.44, "186,72,44", 0.11],
      ]);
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

      ctx.globalCompositeOperation = "lighter";
      if (cold) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(spin * 0.5);
        ctx.drawImage(cold, -cold.width / 2, -cold.height / 2);
        ctx.restore();
      }
      if (hot && heatEased > 0.005) {
        const breathe = 1 + 0.07 * Math.sin(now * 0.00035) * heatEased;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(spin * 0.86);
        ctx.globalAlpha = clamp(heatEased * breathe, 0, 1);
        ctx.drawImage(hot, -hot.width / 2, -hot.height / 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = "source-over";

      const gain = 1 + 0.3 * heatEased;
      const twAmp = 0.22 + 0.16 * heatEased;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const th = s.th + spin * (1.9 / (0.55 + s.r / R));
        const x = cx + Math.cos(th) * s.r;
        const y = cy + Math.sin(th) * s.r * 0.62;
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
        ctx.fillStyle = col;
        const sz = s.size + (s.ember ? heatEased * 0.7 : 0);
        if (sz > 1.6) {
          ctx.beginPath();
          ctx.arc(x, y, sz, 0, Math.PI * 2);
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
      window.removeEventListener("resize", onResize);
    };
  }, [moving, stillKey]);

  return (
    <>
      <canvas ref={ref} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, display: "block" }} />
      <div
        style={{
          position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
          background:
            "radial-gradient(120% 80% at 50% 118%, rgba(201,162,75,0.10), transparent 55%)," +
            "radial-gradient(100% 100% at 50% 45%, transparent 52%, rgba(2,3,7,0.72))",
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

/* Build the permanent record written to the archive when a game ends. */
function toArchiveRecord(state, durationMs, completed = true) {
  const ranked = [...state.players].sort((a, b) => b.vp - a.vp || a.totalMs - b.totalMs);
  const winner = ranked[0];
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
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Chakra+Petch:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');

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

@keyframes ti4-breathe {
  0%, 100% { box-shadow: 0 0 0 1px ${T.amber}, 0 0 40px -8px rgba(201,162,75,0.6); }
  50%      { box-shadow: 0 0 0 1px ${T.amberHi}, 0 0 64px -6px rgba(233,209,145,0.8); }
}
@keyframes ti4-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes ti4-toast { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes ti4-pop { from { opacity: 0; transform: scale(.72); } to { opacity: 1; transform: scale(1); } }
.ti4-breathe { animation: ti4-breathe 3.6s ease-in-out infinite; }
@keyframes ti4-breathe-soft {
  0%, 100% { box-shadow: 0 0 0 0 rgba(201,162,75,0.34); }
  50%      { box-shadow: 0 0 0 7px rgba(201,162,75,0); }
}
.ti4-breathe-soft { animation: ti4-breathe-soft 2.6s ease-out infinite; }
@keyframes ti4-ring-pulse {
  0%, 100% { opacity: 1; stroke-width: 3; }
  50%      { opacity: 0.45; stroke-width: 2; }
}
.ti4-ring-pulse { animation: ti4-ring-pulse 2.4s ease-in-out infinite; }
.ti4-rise { animation: ti4-rise 280ms ease-out both; }
.ti4-toast { animation: ti4-toast 190ms ease-out both; }
.ti4-pop { animation: ti4-pop 500ms cubic-bezier(.2,1.3,.4,1) both; }

@media (prefers-reduced-motion: reduce) {
  .ti4-breathe { animation: none; box-shadow: 0 0 0 1px ${T.amberHi}, 0 0 34px -6px rgba(201,162,75,0.5); }
  .ti4-breathe-soft { animation: none; box-shadow: 0 0 0 3px rgba(201,162,75,0.3); }
  .ti4-ring-pulse { animation: none; }
  .ti4-rise, .ti4-toast, .ti4-pop { animation: none; }
}
    `}</style>
  );
}

/* ============================================================
   UI PRIMITIVES
   ============================================================ */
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

function Eyebrow({ children, style }) {
  return (
    <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.26em", textTransform: "uppercase", color: T.amberLo, fontWeight: 600, ...style }}>
      {children}
    </div>
  );
}

function GoldTitle({ children, size = 34, style }) {
  return (
    <div
      style={{
        fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: "0.06em",
        backgroundImage: `linear-gradient(180deg, ${T.amberHi}, ${T.amber} 55%, ${T.amberLo})`,
        WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
        textShadow: "0 0 38px rgba(201,162,75,0.18)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Masthead({ eyebrow, title, sub, size }) {
  return (
    <div style={{ textAlign: "center" }}>
      {eyebrow && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 12 }}>
          <span style={{ height: 1, width: 46, background: `linear-gradient(90deg, transparent, ${T.amberLo})` }} />
          <Eyebrow style={{ color: T.amber, letterSpacing: "0.42em" }}>{eyebrow}</Eyebrow>
          <span style={{ height: 1, width: 46, background: `linear-gradient(90deg, ${T.amberLo}, transparent)` }} />
        </div>
      )}
      <GoldTitle size={size}>{title}</GoldTitle>
      {sub && (
        <div style={{ fontFamily: BODY, color: T.dim, fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", marginTop: 12 }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function Btn({ children, onClick, tone = "quiet", size = "md", disabled, full, style, title, accent }) {
  const [down, setDown] = useState(false);
  const pads = { sm: "8px 13px", md: "12px 19px", lg: "16px 28px" };
  const fonts = { sm: 11.5, md: 12.5, lg: 14 };
  const solidBg = accent
    ? `linear-gradient(180deg, ${accent}, ${accent})`
    : `linear-gradient(180deg, ${T.amberHi}, ${T.amber} 60%, ${T.amberLo})`;
  const tones = {
    solid: { bg: solidBg, fg: accent ? "#0b0d12" : "#1a1305", border: accent || T.amber, shadow: "0 12px 30px rgba(201,162,75,0.24), inset 0 1px 0 rgba(255,255,255,0.4)" },
    quiet: { bg: "rgba(0,0,0,0.32)", fg: T.ice, border: T.edge, shadow: "none" },
    /* The commonest action in the game, so it reads as a real button rather
       than a dark gap between the coloured strategy cards. */
    steel: {
      bg: "linear-gradient(180deg, #b9c2d2, #8e99ad 62%, #6f7a8e)",
      fg: "#10141c",
      border: "#c7cfdd",
      shadow: "0 12px 30px rgba(150,170,205,0.20), inset 0 1px 0 rgba(255,255,255,0.45)",
    },
    ghost: { bg: "transparent", fg: T.dim, border: "rgba(201,162,75,0.10)", shadow: "none" },
    danger: { bg: "rgba(217,122,106,0.08)", fg: T.danger, border: "rgba(217,122,106,0.42)", shadow: "none" },
  };
  const t = tones[tone] || tones.quiet;
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9,
        padding: pads[size], fontSize: fonts[size], fontFamily: BODY, fontWeight: 600,
        letterSpacing: "0.13em", textTransform: "uppercase",
        background: t.bg, color: t.fg,
        border: `1px solid ${t.border}`, borderRadius: 9,
        boxShadow: disabled ? "none" : t.shadow,
        width: full ? "100%" : undefined,
        opacity: disabled ? 0.34 : 1,
        filter: disabled && tone === "solid" ? "grayscale(0.6) brightness(0.75)" : "none",
        transform: down && !disabled ? "translateY(1px)" : "none",
        transition: "opacity 130ms, transform 70ms, box-shadow 160ms",
        cursor: disabled ? "default" : "pointer",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Panel({ children, style, pad = 20, lift }) {
  return (
    <div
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
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 60, background: "rgba(2,4,9,0.8)",
        backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      }}
    >
      <div
        className="ti4-rise ti4-scroll"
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
            <Btn tone="ghost" size="sm" onClick={onClose}>Close</Btn>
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
        {value}
      </div>
      {btn("+", +1)}
    </div>
  );
}

/* Checklist row. Deliberately chunky: these get tapped with a
   thumb from across a table, often by someone holding dice. */
function CheckRow({ index, label, checked, onToggle }) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: "flex", alignItems: "center", gap: 15, padding: "15px 12px", borderRadius: 9,
        textAlign: "left", width: "100%",
        background: checked ? "rgba(201,162,75,0.08)" : "transparent",
        borderBottom: `1px solid ${T.edge}`,
      }}
    >
      <span
        style={{
          width: 30, height: 30, flex: "none", borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center",
          border: `1px solid ${checked ? T.amber : T.edgeUp}`,
          background: checked ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : "rgba(0,0,0,0.3)",
          color: "#1a1305", fontSize: 17, fontWeight: 700,
        }}
      >
        {checked && <Icon name="check" size={17} color="#1a1305" width={7} />}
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
          <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: T.faint }}>
            {factionOf(player.factionId)?.short}
          </div>
        </div>
      )}
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <button onClick={() => onChange(!value)} style={{ display: "flex", alignItems: "center", gap: 11 }}>
      <div
        style={{
          width: 46, height: 26, borderRadius: 20, padding: 2,
          background: value ? `linear-gradient(90deg, rgba(201,162,75,0.28), rgba(201,162,75,0.5))` : "rgba(0,0,0,0.35)",
          border: `1px solid ${value ? T.amber : T.edge}`,
          display: "flex", justifyContent: value ? "flex-end" : "flex-start",
          transition: "background 260ms",
        }}
      >
        <div
          style={{
            width: 20, height: 20, borderRadius: 99,
            background: value ? `linear-gradient(180deg, ${T.amberHi}, ${T.amber})` : "linear-gradient(180deg,#6b7488,#3c4457)",
            boxShadow: "0 2px 5px rgba(0,0,0,0.5)", transition: "background 260ms",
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
function MenuCard({ glyph, title, desc, onClick, tone, badge }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={{
        display: "flex", alignItems: "center", gap: 20, textAlign: "left", width: "100%",
        padding: "22px 24px", borderRadius: 14,
        background: tone === "primary"
          ? "linear-gradient(180deg, rgba(201,162,75,0.14), rgba(201,162,75,0.05))"
          : `linear-gradient(180deg, ${T.hullUp}, ${T.hull})`,
        border: `1px solid ${tone === "primary" ? T.edgeUp : T.edge}`,
        boxShadow: hover ? "0 26px 60px rgba(0,0,0,0.5)" : "0 18px 44px rgba(0,0,0,0.4)",
        transform: hover ? "translateY(-2px)" : "none",
        transition: "transform 200ms, box-shadow 200ms, border-color 200ms",
      }}
    >
      <div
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
        <div style={{ fontFamily: BODY, fontSize: 13, color: T.dim, marginTop: 5, lineHeight: 1.45 }}>{desc}</div>
      </div>
      <Icon name="chevronRight" size={17} color={T.amberLo} width={6} style={{ flex: "none" }} />
    </button>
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
  return (
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "44px 20px 56px", position: "relative", zIndex: 2 }}>
      <div style={{ maxWidth: 660, margin: "0 auto" }}>
        <Masthead eyebrow="Twilight Imperium IV" title="EXTRACOMPUTER" sub="Draft · Track · Archive" size={44} />

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 40 }}>
          {resumable && (
            <MenuCard
              tone="primary"
              glyph={GLYPH.resume}
              title="Resume game"
              badge={`Round ${resumable.present.round}`}
              desc={`${resumable.present.players.length} players, ${resumable.present.phase} phase. Saved ${new Date(resumable.at).toLocaleString()}.`}
              onClick={onResume}
            />
          )}
          <MenuCard
            glyph={GLYPH.play}
            title="New game"
            desc="Seat the table, then track strategy, initiative, points and time through every round."
            onClick={onNewGame}
          />
          <MenuCard
            glyph={GLYPH.draft}
            title="Faction draft"
            desc="Spin the dial to deal each commander a hand of factions, then carry the picks straight into a game."
            onClick={onDraft}
          />
          <MenuCard
            glyph={GLYPH.archive}
            title="Archive"
            badge={archiveCount ? `${archiveCount} game${archiveCount === 1 ? "" : "s"}` : undefined}
            desc="Every finished game, with total hours at the table for each faction."
            onClick={onArchive}
          />
        </div>

        <div style={{ textAlign: "center", marginTop: 44, fontFamily: BODY, fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint }}>
          30 factions · Base + Prophecy of Kings + Codex + Thunder&apos;s Edge
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ARCHIVE
   ============================================================ */
function Stat({ k, v, sub }) {
  return (
    <Panel pad={16} style={{ textAlign: "center", flex: 1, minWidth: 130 }}>
      <Eyebrow>{k}</Eyebrow>
      <div style={{ fontFamily: DISPLAY, fontSize: 24, fontWeight: 600, color: T.ice, marginTop: 8 }}>{v}</div>
      {sub && <div style={{ fontFamily: BODY, fontSize: 11, color: T.faint, marginTop: 4 }}>{sub}</div>}
    </Panel>
  );
}

function Archive({ archive, onBack, onClear }) {
  const [confirm, setConfirm] = useState(false);
  const [view, setView] = useState("factions");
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
              <Stat k="Games" v={archive.length} sub={archive.some((g) => g.completed === false) ? `${archive.filter((g) => g.completed !== false).length} finished` : undefined} />
              <Stat k="Hours played" v={fmtLong(totalMs)} />
              <Stat k="Average game" v={fmtLong(avgMs)} />
              <Stat k="Longest" v={fmtLong(Math.max(...archive.map((g) => g.durationMs || 0)))} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "26px 0 14px", flexWrap: "wrap" }}>
              <Eyebrow>Time at the table</Eyebrow>
              <div style={{ display: "flex", gap: 6 }}>
                {[{ id: "factions", label: "By faction" }, { id: "commanders", label: "By commander" }].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setView(t.id)}
                    style={{
                      padding: "7px 13px", borderRadius: 7, fontFamily: BODY, fontSize: 11, fontWeight: 600,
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

            <Panel pad={8}>
              {rows.map((f, i) => {
                const meta = view === "factions" ? factionOf(f.factionId) : null;
                const label = view === "factions" ? (meta?.short || f.factionId) : f.name;
                return (
                  <div
                    key={label + i}
                    style={{
                      display: "flex", alignItems: "center", gap: 14, padding: "12px 12px",
                      borderBottom: i === rows.length - 1 ? "none" : `1px solid ${T.edge}`,
                    }}
                  >
                    <span style={{ fontFamily: MONO, fontSize: 12, color: T.faint, width: 20, flex: "none" }}>{i + 1}</span>
                    {view === "factions"
                      ? <Sigil id={f.factionId} size={26} color={T.amberHi} width={6} />
                      : <span style={{ width: 26, flex: "none" }} />}
                    <div style={{ width: 132, flex: "none", minWidth: 0 }}>
                      <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {label}
                      </div>
                      <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint }}>
                        {f.games} game{f.games === 1 ? "" : "s"} · {f.wins} win{f.wins === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 60, height: 10, borderRadius: 99, background: "rgba(0,0,0,0.4)", border: `1px solid ${T.edge}`, overflow: "hidden" }}>
                      <div style={{ width: `${(f.totalMs / maxRowMs) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${T.amberLo}, ${T.amberHi})` }} />
                    </div>
                    <div style={{ textAlign: "right", flex: "none", width: 118 }}>
                      <div style={{ fontFamily: MONO, fontSize: 15, color: T.amberHi, fontWeight: 600 }}>{fmtLong(f.totalMs)}</div>
                      <div style={{ fontFamily: BODY, fontSize: 10, color: T.faint }}>
                        {fmtLong(f.totalMs / f.games)} per game{f.turns ? ` · ${fmtClock(f.totalMs / f.turns)} per turn` : ""}
                      </div>
                    </div>
                  </div>
                );
              })}
            </Panel>

            <Rule label="Games" />
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {archive.map((g) => (
                <Panel key={g.id} pad={15}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ minWidth: 150 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice }}>
                          {new Date(g.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        {g.completed === false && (
                          <span style={{ fontFamily: BODY, fontSize: 8.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.faint, border: `1px solid ${T.edge}`, borderRadius: 5, padding: "2px 6px" }}>
                            Unfinished
                          </span>
                        )}
                      </div>
                      <div style={{ fontFamily: BODY, fontSize: 11, color: T.faint, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                        {g.rounds} rounds · {fmtLong(g.durationMs)}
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
  const S = useRef({ angle: 0, hi: -1, list: [], CS: 0, DPR: 1, spinning: false });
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
        ctx.fillStyle = on ? "#fff8e6" : "rgba(234,229,214,0.94)";
        ctx.shadowColor = "rgba(0,0,0,0.85)";
        ctx.shadowBlur = 3;
        ctx.fillText(label, 0, 0);
        ctx.shadowBlur = 0;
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
    hex(c, c, rHub * 0.52);
    const gold = ctx.createLinearGradient(0, c - rHub, 0, c + rHub);
    gold.addColorStop(0, "#f6e6bd");
    gold.addColorStop(0.55, "#c9a24b");
    gold.addColorStop(1, "#8a6d2e");
    ctx.fillStyle = gold; ctx.fill();
    hex(c, c, rHub * 0.21);
    ctx.fillStyle = "#180f03"; ctx.fill();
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
  useEffect(() => { S.current.hi = -1; draw(); }, [listSig, draw]);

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
      const dur = reduce ? 400 : 4200;
      const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        S.current.angle = start + (finalR - start) * ease(t);
        S.current.hi = t >= 1 ? targetIndex : -1;
        draw();
        if (t < 1) requestAnimationFrame(frame);
        else {
          S.current.angle = finalR % TWO;
          S.current.spinning = false;
          draw();
          done && done();
        }
      };
      requestAnimationFrame(frame);
    },
  }), [draw]);

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "min(84vw, 440px)", aspectRatio: "1", margin: "4px auto 0" }}>
      <svg
        viewBox="0 0 40 34"
        style={{
          position: "absolute", top: -9, left: "50%", transform: "translateX(-50%)", zIndex: 5,
          width: 40, height: 34,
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

function Draft({ onExit, onUseFactions }) {
  const [phase, setPhase] = useState("setup");
  const [exp, setExp] = useState({ base: true, pok: true, codex: true, te: false });
  const [count, setCount] = useState(4);
  const [drafts, setDrafts] = useState(3);
  const [seats, setSeats] = useState(() => Array.from({ length: 8 }, () => ({ id: uid(), name: "", bans: {} })));
  const [openBans, setOpenBans] = useState(null);
  const [engine, setEngine] = useState(null);
  const [choices, setChoices] = useState({});
  const [landed, setLanded] = useState(null);
  const wheelRef = useRef(null);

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
    setEngine({ pool: pool.slice(), players, queue, ti: 0, rounds: drafts });
    setLanded(null);
    setChoices({});
    setPhase("spin");
  };

  /* ---------- setup ---------- */
  if (phase === "setup") {
    const ready = problems.errs.length === 0;
    return (
      <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "28px 18px 48px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
          <div style={{ display: "flex", marginBottom: 20 }}>
            <Btn tone="ghost" size="sm" onClick={onExit}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
          </div>
          <Masthead eyebrow="Twilight Imperium" title="FACTION DRAFT" sub="Spin the dial · claim the galaxy" size={38} />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.15fr", gap: 16, marginTop: 30 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Panel>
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
                  <span style={{ fontFamily: DISPLAY, fontSize: 16, color: T.amber }}>{pool.length}</span> factions in the pool
                </div>
              </Panel>

              <Panel>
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

            <Panel>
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
                            display: "flex", alignItems: "center", gap: 7, padding: "7px 11px", borderRadius: 8,
                            border: `1px solid ${banCount ? "rgba(217,122,106,0.4)" : T.edge}`,
                            color: banCount ? T.danger : T.dim,
                            fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase",
                          }}
                        >
                          Bans{banCount ? ` ${banCount}` : ""} <Icon name="chevronDown" size={11} width={7} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                        </button>
                      </div>
                      {open && (
                        <div style={{ padding: "0 12px 14px" }}>
                          {EXPANSIONS.filter((e) => exp[e.key]).map((e) => (
                            <div key={e.key}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0 8px" }}>
                                <Eyebrow style={{ fontSize: 9 }}>{e.name}</Eyebrow>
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
                                        fontFamily: BODY, fontSize: 11.5, padding: "6px 11px", borderRadius: 20,
                                        border: `1px solid ${on ? "rgba(217,122,106,0.5)" : T.edge}`,
                                        background: on ? "rgba(217,122,106,0.14)" : "rgba(255,255,255,0.02)",
                                        color: on ? "#e7a99b" : T.dim,
                                        textDecoration: on ? "line-through" : "none",
                                      }}
                                    >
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

    /* The dial stays exactly as it landed, needle on the result, until
       Continue is pressed. Removing the faction on landing redrew the dial
       one slice short under a stationary needle, so it appeared to point
       at a different faction than the one just drafted. */
    const doSpin = () => {
      if (!eligible.length || landed) return;
      const target = Math.floor(Math.random() * eligible.length);
      wheelRef.current && wheelRef.current.spin(target, () => {
        setLanded({ faction: eligible[target], player, playerIndex: pi });
      });
    };

    /* Continue is where the pick is actually committed: into the player's
       hand and out of the pool, then on to the next spin. */
    const advance = () => {
      const pick = landed;
      setLanded(null);
      setEngine((e) => {
        let { players, pool } = e;
        if (pick) {
          players = players.map((p, i) => (i === pick.playerIndex ? { ...p, picks: [...p.picks, pick.faction] } : p));
          pool = pool.filter((f) => f.id !== pick.faction.id);
        }
        return { ...e, players, pool, ti: e.ti + 1 };
      });
    };

    return (
      <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "18px 18px 40px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
            <Btn tone="ghost" size="sm" onClick={onExit}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
            <div style={{ flex: 1 }} />
            <Btn tone="ghost" size="sm" onClick={() => { setPhase("setup"); setEngine(null); setLanded(null); }}>Restart draft</Btn>
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
            {[
              { k: "Round", v: `${round} / ${engine.rounds}` },
              { k: "Spinning for", v: player.name, dot: colorOf(player.colorId).hex },
              { k: "Pool left", v: engine.pool.length },
            ].map((s) => (
              <Panel key={s.k} pad={12} style={{ flex: 1, textAlign: "center" }}>
                <Eyebrow>{s.k}</Eyebrow>
                <div style={{ fontFamily: DISPLAY, fontSize: 18, color: T.ice, marginTop: 6, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 24 }}>
                  {s.dot && <span style={{ width: 11, height: 11, borderRadius: 99, background: s.dot }} />}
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
              minHeight: 92, display: "flex", alignItems: "center", justifyContent: "center",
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
                  <Crest factionId={landed.faction.id} color={T.amberHi} size={46} state="active" />
                  <div style={{ minWidth: 0 }}>
                    <Eyebrow style={{ color: T.amber, letterSpacing: "0.3em" }}>Drafted</Eyebrow>
                    <div
                      style={{
                        fontFamily: DISPLAY, fontWeight: 700, fontSize: 19, color: T.amberHi,
                        lineHeight: 1.2, marginTop: 4, textShadow: "0 0 22px rgba(233,209,145,0.35)",
                      }}
                    >
                      {landed.faction.name}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 5, fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.dim }}>
                      <span style={{ width: 9, height: 9, borderRadius: 99, flex: "none", background: colorOf(landed.player.colorId).hex }} />
                      {landed.player.name}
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

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginTop: 14 }}>
            {eligible.length === 0 ? (
              <>
                <div style={{ fontFamily: BODY, fontSize: 12.5, color: T.warn, textAlign: "center", maxWidth: 340 }}>
                  No eligible factions remain for {player.name}. Their draft is capped.
                </div>
                <Btn tone="solid" size="lg" onClick={advance} style={{ minWidth: 240, borderRadius: 40 }}>Continue</Btn>
              </>
            ) : landed ? (
              <Btn tone="solid" size="lg" onClick={advance} style={{ minWidth: 240, borderRadius: 40 }}>
                {engine.ti >= engine.queue.length - 1 ? "Reveal results" : "Continue"}
              </Btn>
            ) : (
              <Btn
                tone="solid"
                size="lg"
                accent={T.energy}
                onClick={doSpin}
                style={{ minWidth: 240, borderRadius: 40, color: "#04141a" }}
              >
                Spin for {firstName(player.name)}
              </Btn>
            )}
          </div>

          <Rule label="Ledger" style={{ marginTop: 30 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
            {engine.players.map((p, i) => (
              <Panel key={p.id} pad={12} lift={i === pi} style={{ borderColor: i === pi ? T.amber : T.edge }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: colorOf(p.colorId).hex }} />
                  <span style={{ fontFamily: DISPLAY, fontSize: 13.5, color: T.ice, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                  <span style={{ fontFamily: MONO, fontSize: 10, color: T.faint }}>{p.picks.length}/{engine.rounds}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {Array.from({ length: engine.rounds }).map((_, k) => {
                    const f = p.picks[k];
                    return (
                      <div key={k} style={{ display: "flex", gap: 7, alignItems: "center", fontFamily: BODY, fontSize: 12, color: f ? T.amberHi : T.faint }}>
                        <Icon name={f ? "diamond" : "diamondOpen"} size={9} width={8} color={f ? T.amberHi : T.faint} />
                        {f ? f.short : "—"}
                      </div>
                    );
                  })}
                </div>
              </Panel>
            ))}
          </div>
        </div>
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
    return (
      <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "28px 18px 48px", position: "relative", zIndex: 2 }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <Masthead eyebrow="The dial has spoken" title="YOUR HANDS" sub="Tap one faction each to lock it in" size={34} />

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 14, marginTop: 30 }}>
            {engine.players.map((p, i) => (
              <Panel key={p.id} pad={0} style={{ overflow: "hidden" }}>
                <div style={{ height: 4, background: colorOf(p.colorId).hex }} />
                <div style={{ padding: "16px 18px 18px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 3 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 99, background: colorOf(p.colorId).hex }} />
                    <span style={{ fontFamily: DISPLAY, fontSize: 18, fontWeight: 700, color: T.ice }}>{p.name}</span>
                  </div>
                  <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: T.faint, marginBottom: 14 }}>
                    {choices[i] ? "Locked in" : `Choose one of ${p.picks.length}`}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {p.picks.map((f, k) => {
                      const on = choices[i] === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => setChoices((c) => ({ ...c, [i]: on ? undefined : f.id }))}
                          style={{
                            display: "flex", alignItems: "center", gap: 11, padding: "10px 12px", borderRadius: 9, textAlign: "left",
                            border: `1px solid ${on ? T.amber : T.edge}`,
                            background: on ? "rgba(201,162,75,0.14)" : "rgba(0,0,0,0.26)",
                            opacity: choices[i] && !on ? 0.4 : 1,
                          }}
                        >
                          <span style={{ fontFamily: MONO, fontSize: 11, color: T.amberLo, border: `1px solid ${T.edge}`, borderRadius: 5, width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                            {k + 1}
                          </span>
                          <Sigil id={f.id} size={22} color={on ? T.amberHi : T.dim} width={7} />
                          <span style={{ fontFamily: DISPLAY, fontSize: 14, color: on ? T.amberHi : T.ice }}>{f.short}</span>
                        </button>
                      );
                    })}
                    {p.picks.length === 0 && (
                      <div style={{ fontFamily: BODY, fontSize: 12, color: T.warn }}>Bans left nothing to deal.</div>
                    )}
                  </div>
                </div>
              </Panel>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 34 }}>
            <Btn tone="ghost" onClick={onExit}>Back to menu</Btn>
            <Btn onClick={() => { setPhase("setup"); setEngine(null); }}>Draft again</Btn>
            <Btn tone="solid" size="lg" disabled={!allChosen} onClick={handOff}>Start game with these</Btn>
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
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "28px 20px 44px", position: "relative", zIndex: 2 }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <div style={{ display: "flex", marginBottom: 20 }}>
          <Btn tone="ghost" size="sm" onClick={onExit}><Icon name="chevronLeft" size={12} width={7} />Menu</Btn>
        </div>

        <Masthead
          eyebrow="Twilight Imperium IV"
          title="SEAT THE TABLE"
          sub={prefill ? "Carried over from the draft" : "Clockwise, in the order you are actually sitting"}
          size={34}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", margin: "30px 0 18px" }}>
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
              <Panel key={s.id} pad={15} lift={isSpeaker}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <Eyebrow>Seat {i + 1}</Eyebrow>
                  <button
                    onClick={() => setSpeakerSeat(i)}
                    style={{
                      fontFamily: BODY, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700,
                      padding: "5px 10px", borderRadius: 6,
                      border: `1px solid ${isSpeaker ? T.amber : T.edge}`,
                      color: isSpeaker ? T.amberHi : T.faint,
                      background: isSpeaker ? "rgba(201,162,75,0.14)" : "transparent",
                    }}
                  >
                    Speaker
                  </button>
                </div>

                <button onClick={() => setPickerFor(i)} style={{ display: "flex", alignItems: "center", gap: 13, width: "100%", textAlign: "left", padding: "4px 0 13px" }}>
                  <Crest factionId={s.factionId} color={c} size={46} dim={!s.factionId} />
                  <div style={{ minWidth: 0 }}>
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
                    padding: "8px 14px", borderRadius: 7, fontFamily: MONO, fontSize: 13,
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
                    padding: "8px 12px", borderRadius: 7, fontFamily: MONO, fontSize: 12,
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

        <div style={{ marginTop: 32, display: "flex", justifyContent: "center" }}>
          <Btn tone="solid" size="lg" disabled={!ready} onClick={start} style={{ minWidth: 280, fontFamily: DISPLAY, fontSize: 16 }}>
            Begin round 1
          </Btn>
        </div>
        {!ready && (
          <div style={{ textAlign: "center", marginTop: 12, fontFamily: BODY, fontSize: 12, color: T.faint }}>
            Give every seat a faction and a colour to continue.
          </div>
        )}
      </div>

      <Modal open={pickerFor !== null} onClose={() => setPickerFor(null)} title={`Seat ${(pickerFor ?? 0) + 1} — choose faction`} width={800}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))", gap: 8 }}>
          {pool.map((f) => {
            const taken = usedFactions.includes(f.id) && seats[pickerFor ?? 0]?.factionId !== f.id;
            const on = seats[pickerFor ?? 0]?.factionId === f.id;
            return (
              <button
                key={f.id}
                disabled={taken}
                onClick={() => { setSeat(pickerFor, { factionId: f.id }); setPickerFor(null); }}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 8,
                  border: `1px solid ${on ? T.amber : T.edge}`,
                  background: on ? "rgba(201,162,75,0.12)" : "rgba(0,0,0,0.3)",
                  opacity: taken ? 0.22 : 1, textAlign: "left",
                }}
              >
                <Sigil id={f.id} size={26} color={on ? T.amberHi : T.dim} width={6} />
                <div style={{ fontFamily: DISPLAY, fontSize: 13, fontWeight: 600, color: T.ice }}>{f.short}</div>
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

function IconBtn({ glyph, onClick, disabled, label, strong }) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      style={{
        width: 44, height: 44, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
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
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 16, padding: "0 14px", height: 64, flex: "none",
        borderBottom: `1px solid ${T.edge}`,
        background: "rgba(6,10,19,0.86)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 11, flex: "none" }}>
        <span style={{ fontFamily: MONO, fontSize: 12, color: T.amber, fontWeight: 600 }}>R{state.round}</span>
        <span style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, letterSpacing: "0.06em" }}>
          {PHASE_LABEL[state.phase]}
        </span>
      </div>

      <button
        onClick={() => dispatch({ type: paused ? "RESUME" : "PAUSE" })}
        title={paused ? "Resume" : "Pause"}
        style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 11px", borderRadius: 8, border: `1px solid ${paused ? T.amber : T.edge}`, flex: "none" }}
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
          display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, flex: "none",
          border: `1px solid ${battle ? "rgba(217,122,106,0.6)" : T.edge}`,
          background: battle ? "rgba(217,122,106,0.14)" : "transparent",
          color: battle ? "#f0b4a6" : T.faint,
          transition: "background 200ms, border-color 200ms, color 200ms",
        }}
      >
        <Icon name="battle" size={14} width={6} />
        <span style={{ fontFamily: BODY, fontSize: 9.5, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" }}>
          Battle
        </span>
      </button>

      <button onClick={onScores} className="ti4-scroll" style={{ flex: 1, display: "flex", gap: 6, overflowX: "auto", justifyContent: "center" }}>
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
              <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: top ? T.amberHi : T.ice }}>{p.vp}</span>
            </div>
          );
        })}
      </button>

      <div style={{ display: "flex", gap: 6, flex: "none" }}>
        <IconBtn label="Undo" glyph={<Icon name="undo" size={19} width={5} />} onClick={onUndo} disabled={!canUndo} strong />
        <IconBtn label="Redo" glyph={<Icon name="redo" size={19} width={5} />} onClick={onRedo} disabled={!canRedo} />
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
    <Modal open={open} onClose={onClose} title="Scores" width={580}>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {state.players.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", background: "rgba(0,0,0,0.28)", border: `1px solid ${T.edge}`, borderRadius: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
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

function StrategyPhase({ state, dispatch }) {
  const picker = currentPicker(state);
  const done = !picker;
  const [swapA, setSwapA] = useState(null);
  const naalu = state.players.find((p) => p.factionId === "naalu");
  const zeroHolder = state.players.find((p) => p.id === state.zeroTokenId);

  const onCard = (n) => {
    const card = state.cards[n];
    if (card.ownerId) {
      if (done && swapA !== null) {
        if (swapA !== n) dispatch({ type: "SWAP_CARDS", a: swapA, b: n });
        setSwapA(null);
      } else if (done) setSwapA(n);
      else dispatch({ type: "UNPICK_CARD", n });
      return;
    }
    if (picker) dispatch({ type: "PICK_CARD", playerId: picker.id, n });
  };

  return (
    <div className="ti4-scroll" style={{ flex: 1, overflowY: "auto", padding: "18px 18px 22px", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, minHeight: 56, marginBottom: 16 }}>
        {picker ? (
          <>
            <Sigil id={picker.factionId} size={40} color={colorOf(picker.colorId).hex} width={5.5} />
            <div>
              <Eyebrow>Choosing now</Eyebrow>
              <div style={{ fontFamily: DISPLAY, fontSize: 20, fontWeight: 600, color: T.ice, marginTop: 4 }}>{picker.name}</div>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center" }}>
            <Eyebrow>All cards taken</Eyebrow>
            <div style={{ fontFamily: DISPLAY, fontSize: 18, fontWeight: 600, color: T.amberHi, marginTop: 5 }}>Resolve end of strategy phase</div>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        {STRATEGIES.map((s) => {
          const card = state.cards[s.n];
          const owner = state.players.find((p) => p.id === card.ownerId);
          const selected = swapA === s.n;
          return (
            <button
              key={s.n}
              onClick={() => onCard(s.n)}
              style={{
                textAlign: "left", padding: "14px 15px 13px", borderRadius: 11, minHeight: 118,
                background: owner ? `linear-gradient(180deg, ${T.hullUp}, ${T.hull})` : "rgba(0,0,0,0.3)",
                border: `1px solid ${selected ? T.amberHi : owner ? T.edgeUp : T.edge}`,
                borderLeft: `3px solid ${s.hex}`,
                opacity: owner && !done ? 0.6 : 1,
                display: "flex", flexDirection: "column", justifyContent: "space-between",
                boxShadow: "0 14px 34px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <span style={{ fontFamily: MONO, fontSize: 26, fontWeight: 600, color: s.hex, lineHeight: 1 }}>{s.n}</span>
                <span style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 600, letterSpacing: "0.04em", color: T.ice }}>{s.name}</span>
              </div>
              <div style={{ marginTop: 12 }}>
                {owner ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Sigil id={owner.factionId} size={24} color={colorOf(owner.colorId).hex} width={6} />
                    <span style={{ fontFamily: BODY, fontSize: 12.5, color: T.dim }}>{owner.name}</span>
                  </div>
                ) : card.tg > 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {Array.from({ length: Math.min(card.tg, 6) }).map((_, i) => (
                      <span key={i} style={{ width: 13, height: 13, borderRadius: 99, background: "rgba(201,162,75,0.24)", border: `1px solid ${T.amber}` }} />
                    ))}
                    <span style={{ fontFamily: MONO, fontSize: 12, color: T.amberHi, marginLeft: 2 }}>+{card.tg} TG</span>
                  </div>
                ) : (
                  <span style={{ fontFamily: BODY, fontSize: 11, color: T.faint, letterSpacing: "0.14em", textTransform: "uppercase" }}>Available</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {done && (
        <div className="ti4-rise" style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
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
                      display: "flex", alignItems: "center", gap: 7, padding: "8px 12px", borderRadius: 8,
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
function ActionPhase({ state, dispatch, clock }) {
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
  const ringRef = useRef(null);
  const [ring, setRing] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ringRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRing({ w: r.width, h: r.height });
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setRing({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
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
                  zIndex: isActive ? 3 : isNext ? 2 : 1,
                }}
              >
                <div
                  style={{
                    position: "relative", width: 58, height: 58,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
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
                        color: T.amberHi, fontFamily: BODY, fontSize: 8, fontWeight: 700, letterSpacing: "0.18em",
                      }}
                    >
                      SPEAKER
                    </div>
                  )}
                </div>

                <div
                  style={{
                    fontFamily: DISPLAY, fontSize: 12.5, fontWeight: 600, color: isActive ? T.ice : T.dim,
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
                  <span style={{ fontFamily: MONO, fontSize: 12, color: T.ice }}>{p.vp}</span>
                  <span style={{ fontFamily: BODY, fontSize: 9, letterSpacing: "0.14em", color: T.faint }}>VP</span>
                </div>

                <div
                  data-seat-status={p.id}
                  style={{
                    fontFamily: BODY, fontSize: 9, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase",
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

          <div style={{ position: "absolute", left: "50%", top: `${CARD_CY}%`, transform: "translate(-50%,-50%)", width: "min(310px, 46%)", display: card.mode === "centre" ? "block" : "none" }}>
          {allPassed ? (
            <Panel style={{ textAlign: "center", padding: "26px 20px" }}>
              <Eyebrow>Every player has passed</Eyebrow>
              <div style={{ fontFamily: DISPLAY, fontSize: 16, fontWeight: 600, color: T.ice, margin: "12px 0 18px" }}>
                Round {state.round} action phase complete
              </div>
              <Btn tone="solid" full onClick={() => dispatch({ type: "BEGIN_STATUS_PHASE" })}>Go to status phase</Btn>
            </Panel>
          ) : livePlayer ? (
            <div
              className={slow ? "" : "ti4-breathe"}
              style={{
                background: `linear-gradient(180deg, ${T.hullHi}, ${T.hullSolid})`, borderRadius: 14,
                padding: `${card.pad}px ${card.pad}px ${card.pad - 2}px`, textAlign: "center",
                border: `1px solid ${slow ? T.danger : "transparent"}`,
                boxShadow: slow ? "0 0 38px -8px rgba(217,122,106,0.65)" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "center", marginBottom: card.sigil > 50 ? 10 : 6 }}>
                <Crest factionId={livePlayer.factionId} color={colorOf(livePlayer.colorId).hex} size={card.sigil} state="active" />
              </div>
              <div style={{ fontFamily: DISPLAY, fontSize: card.sigil > 50 ? 20 : 17, fontWeight: 700, color: T.ice, letterSpacing: "0.03em" }}>
                {livePlayer.name}
              </div>
              {card.faction && (
                <div style={{ fontFamily: BODY, fontSize: 10.5, letterSpacing: "0.18em", textTransform: "uppercase", color: T.faint, marginTop: 6 }}>
                  {factionOf(livePlayer.factionId)?.name}
                </div>
              )}
              {state.options.turnTimers && (
                <>
                  <div style={{ fontFamily: MONO, fontSize: card.timer, fontWeight: 600, color: slow ? T.danger : T.amberHi, marginTop: card.sigil > 50 ? 12 : 8 }}>
                    {fmtClock(turnMs)}
                  </div>
                  {card.total && (
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 7, marginTop: 5, opacity: 0.62 }}>
                      <span style={{ fontFamily: MONO, fontSize: 13, color: T.dim }}>{fmtClock(livePlayer.totalMs + turnMs)}</span>
                      <span style={{ fontFamily: BODY, fontSize: 8.5, letterSpacing: "0.22em", textTransform: "uppercase", color: T.faint }}>total</span>
                    </div>
                  )}
                </>
              )}
              {slow && (
                <div style={{ fontFamily: BODY, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: T.danger, marginTop: 6 }}>
                  Someone say something
                </div>
              )}
            </div>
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
          <div
            style={{
              display: "flex", alignItems: "center", gap: 12, margin: "0 16px 10px", padding: "11px 14px", borderRadius: 11, flex: "none",
              border: `1px solid ${slow ? T.danger : T.amber}`,
              background: slow ? "rgba(217,122,106,0.10)" : "rgba(201,162,75,0.10)",
            }}
          >
            <Crest factionId={livePlayer.factionId} color={colorOf(livePlayer.colorId).hex} size={card.sigil} state="active" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: DISPLAY, fontSize: 16, fontWeight: 700, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {livePlayer.name}
              </div>
              <div style={{ fontFamily: BODY, fontSize: 9.5, letterSpacing: "0.18em", textTransform: "uppercase", color: T.faint }}>
                {factionOf(livePlayer.factionId)?.short} · playing now
              </div>
            </div>
            {state.options.turnTimers && (
              <div style={{ textAlign: "right", flex: "none" }}>
                <div style={{ fontFamily: MONO, fontSize: card.timer, fontWeight: 600, color: slow ? T.danger : T.amberHi, lineHeight: 1.1 }}>
                  {fmtClock(turnMs)}
                </div>
                <div style={{ fontFamily: MONO, fontSize: 10.5, color: T.faint, opacity: 0.75 }}>
                  {fmtClock(livePlayer.totalMs + turnMs)} total
                </div>
              </div>
            )}
          </div>
        ) : null
      )}

      {/* The ring already shows the order of play. The strip only appears
          when the window is too narrow for the ring to draw at all. */}
      {card.mode === "banner" && (
      <div style={{ flex: "none", padding: "0 16px 12px" }}>
        <Eyebrow style={{ marginBottom: 8 }}>Turn order · round {state.round}</Eyebrow>
        <div className="ti4-scroll" style={{ display: "flex", alignItems: "stretch", overflowX: "auto", paddingBottom: 2 }}>
          {order.map((p, i) => {
            const init = initiativeOf(state, p.id);
            const isActive = active && p.id === active.id;
            const isNext = p.id === nextUp && !isActive;
            return (
              <React.Fragment key={p.id}>
                {i > 0 && (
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
                        <span style={{ fontFamily: BODY, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: T.faint }}>Passed</span>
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

      {!allPassed && livePlayer && (
        <div style={{ borderTop: `1px solid ${T.edge}`, background: "rgba(6,10,19,0.9)", flex: "none" }}>
          <div style={{ display: "flex", alignItems: "stretch", gap: 10, padding: "14px 16px", flexWrap: "wrap" }}>
            {myCards.map((c) => {
              const s = STRATEGIES[c.n - 1];
              return (
                <Btn
                  key={c.n}
                  tone="solid"
                  accent={s.hex}
                  size="lg"
                  disabled={c.used}
                  onClick={once(() => playCard(c.n))}
                  style={{ minHeight: 64, minWidth: 195, fontSize: 15, opacity: c.used ? 0.26 : 1 }}
                >
                  <span style={{ fontFamily: MONO, fontSize: 21, marginRight: 4 }}>{c.n}</span>
                  {c.used ? `${s.name} played` : s.name}
                </Btn>
              );
            })}
            <Btn
              tone="steel"
              size="lg"
              onClick={once(() => dispatch({ type: "TAKE_ACTION", kind: "tactical" }))}
              style={{ minHeight: 64, minWidth: 240, fontSize: 15, flex: 1 }}
            >
              Tactical or component
            </Btn>
            <Btn
              tone="danger"
              size="lg"
              disabled={!canPass}
              onClick={once(() => dispatch({ type: "PASS" }))}
              title={canPass ? "End your round" : "Play your strategy card first"}
              style={{ minHeight: 64, minWidth: 155, fontSize: 15 }}
            >
              Pass
            </Btn>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "0 16px 12px" }}>
            <span style={{ fontFamily: BODY, fontSize: 11.5, color: canPass ? T.faint : T.amberHi }}>
              {canPass
                ? "Everything played. Pass whenever you are done."
                : `Cannot pass yet: ${unplayed.map((c) => STRATEGIES[c.n - 1].name).join(" and ")} still unplayed.`}
            </span>
            <div style={{ flex: 1 }} />
            <Btn tone="ghost" size="sm" onClick={once(() => dispatch({ type: "SKIP_TURN" }))} title="Move on without recording an action">Skip turn</Btn>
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
                  display: "flex", alignItems: "center", gap: 13, padding: "14px 15px", borderRadius: 10, textAlign: "left",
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
function StatusPhase({ state, dispatch }) {
  const [askMecatol, setAskMecatol] = useState(false);
  const done = state.statusSteps.filter(Boolean).length;

  const toAgenda = () => { setAskMecatol(false); dispatch({ type: "BEGIN_AGENDA_PHASE" }); };
  const claimAndGo = () => { dispatch({ type: "SET_CUSTODIANS", value: true }); toAgenda(); };
  const skipToRound = () => { setAskMecatol(false); dispatch({ type: "NEXT_ROUND" }); };

  return (
    <div className="ti4-scroll" style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 14, alignItems: "start" }}>
        <Panel pad={14}>
          <Eyebrow style={{ padding: "0 12px 8px" }}>Status phase, in order</Eyebrow>
          {STATUS_STEPS.map((step, i) => (
            <CheckRow
              key={i}
              index={i + 1}
              label={step}
              checked={state.statusSteps[i]}
              onToggle={() => dispatch({ type: "TOGGLE_STATUS_STEP", index: i })}
            />
          ))}
        </Panel>

        <Panel pad={16}>
          <Eyebrow>Score objectives</Eyebrow>
          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 9 }}>
            {state.players.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <PlayerMark player={p} size={28} showName style={{ flex: 1, minWidth: 0 }} />
                <Stepper value={p.vp} max={state.options.vpLimit} onChange={(v) => dispatch({ type: "ADJUST_VP", playerId: p.id, delta: v - p.vp })} />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <span style={{ fontFamily: BODY, fontSize: 12, color: T.faint }}>{done} of 8 steps done</span>
        {state.custodiansTaken ? (
          <>
            <Btn tone="solid" size="lg" style={{ minWidth: 330, fontFamily: DISPLAY, fontSize: 15 }} onClick={toAgenda}>Go to agenda phase</Btn>
            <span style={{ fontFamily: BODY, fontSize: 11.5, color: T.faint }}>Mecatol Rex is claimed, so the council sits every round.</span>
          </>
        ) : (
          <Btn tone="solid" size="lg" style={{ minWidth: 330, fontFamily: DISPLAY, fontSize: 15 }} onClick={() => setAskMecatol(true)}>End status phase</Btn>
        )}
      </div>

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

  /* flatten the sections so each row keeps a stable global index */
  let cursor = 0;
  const sections = AGENDA_SECTIONS.map((sec) => {
    const rows = sec.steps.map((label) => ({ label, index: cursor++ }));
    return { title: sec.title, rows };
  });

  const ordinal = (i) => ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][i] || `${i + 1}th`;

  return (
    <div className="ti4-scroll" style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 14, alignItems: "start" }}>
        <Panel pad={14}>
          <Eyebrow style={{ padding: "0 12px 4px" }}>The council in session</Eyebrow>
          {sections.map((sec, si) => (
            <div key={sec.title}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: si === 0 ? "12px 12px 8px" : "18px 12px 8px" }}>
                <span style={{ fontFamily: DISPLAY, fontSize: 13, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: T.amber }}>
                  {sec.title}
                </span>
                <div style={{ flex: 1, height: 1, background: T.edge }} />
              </div>
              {sec.rows.map((row) => (
                <CheckRow
                  key={row.index}
                  label={row.label}
                  checked={ag.steps[row.index]}
                  onToggle={() => dispatch({ type: "TOGGLE_AGENDA_STEP", index: row.index })}
                />
              ))}
            </div>
          ))}
        </Panel>

        <Panel pad={16}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <Eyebrow>Unspent influence</Eyebrow>
            <div style={{ flex: 1 }} />
            <Btn tone="ghost" size="sm" onClick={() => dispatch({ type: "RESET_INFLUENCE" })}>Clear all</Btn>
          </div>
          <div style={{ fontFamily: BODY, fontSize: 12, color: T.faint, marginBottom: 14, lineHeight: 1.5 }}>
            Set what each player has available, then count down as votes are cast. Listed in voting order.
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))", gap: 10 }}>
            {order.map((p, i) => {
              const v = ag.influence[p.id] || 0;
              const isSpeaker = state.speakerId === p.id;
              const zeal = p.factionId === "argent" && i === 0;
              const bump = (d) => dispatch({ type: "ADJUST_INFLUENCE", playerId: p.id, delta: d });
              return (
                <div
                  key={p.id}
                  style={{
                    borderRadius: 11, padding: "13px 14px 14px",
                    border: `1px solid ${v > 0 ? T.edgeUp : T.edge}`,
                    background: "rgba(0,0,0,0.3)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 3 }}>
                    <Sigil id={p.factionId} size={24} color={colorOf(p.colorId).hex} width={6} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {p.name}
                      </div>
                      <div style={{ fontFamily: BODY, fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: T.faint }}>
                        {factionOf(p.factionId)?.short}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: MONO, fontSize: 10, padding: "3px 7px", borderRadius: 5, flex: "none",
                        border: `1px solid ${isSpeaker || zeal ? T.edgeUp : T.edge}`,
                        color: isSpeaker || zeal ? T.amberHi : T.faint,
                      }}
                      title={zeal ? "Argent Flight votes first (Zeal)" : isSpeaker ? "Speaker votes last" : "Voting position"}
                    >
                      {zeal ? "ZEAL" : isSpeaker ? "LAST" : ordinal(i)}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, margin: "8px 0 10px" }}>
                    <button
                      onClick={() => bump(-1)}
                      disabled={v <= 0}
                      style={{
                        width: 44, height: 44, borderRadius: 9, border: `1px solid ${T.edge}`,
                        background: "rgba(0,0,0,0.4)", color: T.amber, fontSize: 22, opacity: v <= 0 ? 0.26 : 1,
                      }}
                      aria-label="one less influence"
                    >
                      {"\u2212"}
                    </button>
                    <div style={{ fontFamily: MONO, fontSize: 36, fontWeight: 600, color: v > 0 ? T.ice : T.faint, minWidth: 58, textAlign: "center", lineHeight: 1 }}>
                      {v}
                    </div>
                    <button
                      onClick={() => bump(1)}
                      style={{ width: 44, height: 44, borderRadius: 9, border: `1px solid ${T.edge}`, background: "rgba(0,0,0,0.4)", color: T.amber, fontSize: 22 }}
                      aria-label="one more influence"
                    >
                      +
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                    <Btn size="sm" tone="ghost" onClick={() => bump(-5)} disabled={v <= 0} style={{ padding: "6px 10px" }}>−5</Btn>
                    <Btn size="sm" tone="ghost" onClick={() => bump(5)} style={{ padding: "6px 10px" }}>+5</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <span style={{ fontFamily: BODY, fontSize: 12, color: T.faint }}>{doneCount} of {AGENDA_STEP_COUNT} steps done</span>
        <Btn tone="solid" size="lg" style={{ minWidth: 330, fontFamily: DISPLAY, fontSize: 15 }} onClick={() => dispatch({ type: "NEXT_ROUND" })}>
          Start round {state.round + 1}
        </Btn>
      </div>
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
          {state.players.map((p) => (
            <g key={p.id}>
              <polyline
                points={series.map((s, i) => `${xs(i)},${ys(s.vps[p.id] ?? 0)}`).join(" ")}
                fill="none" stroke={colorOf(p.colorId).hex} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.9"
              />
              {series.map((s, i) => (
                <circle key={i} cx={xs(i)} cy={ys(s.vps[p.id] ?? 0)} r="3" fill={colorOf(p.colorId).hex} />
              ))}
            </g>
          ))}
        </svg>
      </div>
    </>
  );
}

function TimeAtTable({ players, totalMs }) {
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
            <div style={{ width: 128, flex: "none", minWidth: 0 }}>
              <div style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: T.ice, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {p.name}
              </div>
              <div style={{ fontFamily: BODY, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint }}>
                {factionOf(p.factionId)?.short}
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 50, height: 12, borderRadius: 99, background: "rgba(0,0,0,0.42)", border: `1px solid ${T.edge}`, overflow: "hidden" }}>
              <div style={{ width: `${(p.totalMs / max) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${colorOf(p.colorId).hex}55, ${colorOf(p.colorId).hex})` }} />
            </div>
            <div style={{ textAlign: "right", flex: "none", width: 128 }}>
              <div style={{ fontFamily: MONO, fontSize: 15, color: T.ice, fontWeight: 600 }}>{fmtClock(p.totalMs)}</div>
              <div style={{ fontFamily: BODY, fontSize: 10, color: T.faint }}>
                {Math.round((p.totalMs / summed) * 100)}% · {p.turns} turns · {p.turns ? fmtClock(p.totalMs / p.turns) : "\u2013"} avg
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

function Summary({ state, clock, onNewGame, onMenu, onArchive }) {
  const ranked = [...state.players].sort((a, b) => b.vp - a.vp || a.totalMs - b.totalMs);
  const winner = ranked[0];

  return (
    <div className="ti4-scroll" style={{ height: "100%", overflowY: "auto", padding: "32px 22px 44px", position: "relative", zIndex: 2 }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <Eyebrow style={{ letterSpacing: "0.42em", color: T.amber }}>The imperium has a new throne</Eyebrow>
          <div style={{ display: "flex", justifyContent: "center", margin: "22px 0 14px" }}>
            <Crest factionId={winner.factionId} color={colorOf(winner.colorId).hex} size={96} state="active" />
          </div>
          <GoldTitle size={30}>{winner.name}</GoldTitle>
          <div style={{ fontFamily: BODY, fontSize: 13, color: T.dim, marginTop: 8 }}>
            {factionOf(winner.factionId)?.name} · {winner.vp} victory points
          </div>
          <div style={{ fontFamily: MONO, fontSize: 13, color: T.faint, marginTop: 14 }}>
            {state.round} rounds · {fmtClock(clock.game)}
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
                      fontSize: 9.5, letterSpacing: "0.18em", textTransform: "uppercase", color: T.faint, fontWeight: 600, whiteSpace: "nowrap",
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
                      <span style={{ display: "block", fontFamily: BODY, fontSize: 10.5, color: T.faint, fontWeight: 400 }}>{factionOf(p.factionId)?.short}</span>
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
    padding: "9px 15px", borderRadius: 8, fontFamily: BODY, fontSize: 11.5, fontWeight: 600,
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
        <div>
          <Eyebrow>Speaker</Eyebrow>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "11px 0 7px" }}>
            {state.players.map((p) => {
              const on = state.speakerId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => dispatch({ type: "SET_SPEAKER", playerId: p.id })}
                  style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "9px 13px", borderRadius: 8,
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
                    padding: "8px 14px", borderRadius: 7, fontFamily: MONO, fontSize: 13,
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
              <div style={{ fontFamily: BODY, fontSize: 11.5, color: T.faint }}>The centre card turns red once a turn runs long. No popup, no interruption.</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 120, 180, 300].map((v) => (
                <button
                  key={v}
                  onClick={() => dispatch({ type: "SET_OPTION", key: "apAlertSeconds", value: v })}
                  style={{
                    padding: "8px 12px", borderRadius: 7, fontFamily: MONO, fontSize: 12,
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
        <div>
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
          <p style={{ margin: 0, color: T.faint, fontSize: 12 }}>Unofficial fan tool. Twilight Imperium is published by Fantasy Flight Games. Every mark here was drawn for this app.</p>
        </div>
      )}
    </Modal>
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
  const [pulse, setPulse] = useState(null);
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

  const doUndo = useCallback(() => { const l = undo(); if (l) say(`Undone — ${l}`); }, [undo, say]);
  const doRedo = useCallback(() => { const l = redo(); if (l) say(`Redone — ${l}`); }, [redo, say]);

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

  const goHome = () => { setMenuOpen(false); setMode("home"); };

  const abandon = async () => {
    setMenuOpen(false);
    const wrote = await archiveInProgress();
    setPrefill(null);
    dispatch({ type: "RESET" });
    setMode("home");
    if (wrote) say("Unfinished game filed in the archive");
  };

  const startFresh = async () => {
    const wrote = await archiveInProgress();
    setPrefill(null);
    dispatch({ type: "RESET" });
    setMode("game");
    if (wrote) say("Previous game filed in the archive");
  };

  const startFromDraft = async (players) => {
    const wrote = await archiveInProgress();
    setPrefill(players);
    dispatch({ type: "RESET" });
    setMode("game");
    if (wrote) say("Previous game filed in the archive");
  };

  const resume = () => { restore(resumable); setResumable(null); setMode("game"); };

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
        onDraft={() => setMode("draft")}
        onArchive={() => setMode("archive")}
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
        onStart={(cfg) => { setPrefill(null); dispatch({ type: "START_GAME", ...cfg }); }}
      />
    );
  } else if (state.stage === "ended") {
    body = (
      <Summary
        state={state}
        clock={clock}
        onMenu={goHome}
        onArchive={() => setMode("archive")}
        onNewGame={startFresh}
      />
    );
  } else {
    body = (
      <>
        <TopBar
          state={state}
          dispatch={dispatch}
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

        <VictoryBanner state={state} onEnd={() => dispatch({ type: "END_GAME" })} />

        {state.pausedAt && (
          <div style={{ padding: "9px 16px", textAlign: "center", background: "rgba(201,162,75,0.07)", borderBottom: `1px solid ${T.edge}`, flex: "none" }}>
            <span style={{ fontFamily: BODY, fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: T.dim }}>
              Paused — tap the clock to resume
            </span>
          </div>
        )}

        <div key={state.phase + state.round} className="ti4-rise" style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative", zIndex: 2 }}>
          {state.phase === "strategy" && <StrategyPhase state={state} dispatch={dispatch} />}
          {state.phase === "action" && <ActionPhase state={state} dispatch={dispatch} clock={clock} />}
          {state.phase === "status" && <StatusPhase state={state} dispatch={dispatch} />}
          {state.phase === "agenda" && state.agenda && <AgendaPhase state={state} dispatch={dispatch} />}
        </div>

        <ScoresPanel
          open={scoresOpen}
          onClose={() => setScoresOpen(false)}
          state={state}
          dispatch={dispatch}
          onEnd={() => { setScoresOpen(false); dispatch({ type: "END_GAME" }); }}
        />
        <MenuModal
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          state={state}
          dispatch={dispatch}
          depth={depth}
          onHome={goHome}
          onNewGame={abandon}
          onEndGame={() => { setMenuOpen(false); dispatch({ type: "END_GAME" }); }}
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
      {body}
      <Toast message={toast} />
    </div>
  );
}
