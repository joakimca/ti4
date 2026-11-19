/* Builds index.html from src/app.jsx.
 *
 * Compiles with tsc rather than Babel: this repo carries no node_modules,
 * and tsc transpiles JSX perfectly well. React is vendored and inlined, so
 * the published page has no third-party dependency at runtime and works
 * offline once loaded.
 *
 *   node tools/build.js            → index.html
 *   node tools/build.js --check    → build to a temp file and diff, write nothing
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "app.jsx");
const OUT = path.join(ROOT, "index.html");
const CHECK = process.argv.includes("--check");

/* ---- compile ---- */
let src = fs.readFileSync(SRC, "utf8");
src = src.replace(
  /^import React,\s*\{[^}]*\}\s*from\s*"react";\s*$/m,
  "const { useState, useEffect, useRef, useCallback, useMemo } = React;"
);
src = src.replace(/^export default function Extracomputer\(/m, "function Extracomputer(");
if (/^\s*import |^export /m.test(src)) throw new Error("module syntax survived the rewrite");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ti4-build-"));
fs.writeFileSync(path.join(tmp, "app.tsx"), src);
fs.writeFileSync(path.join(tmp, "tsconfig.json"), JSON.stringify({
  compilerOptions: {
    jsx: "react", target: "ES2018", module: "none", moduleResolution: "classic",
    skipLibCheck: true, noEmitOnError: false, strict: false, noImplicitAny: false,
    allowUnreachableCode: true, ignoreDeprecations: "6.0", outDir: ".",
    lib: ["ES2018", "DOM"], types: [],
  },
  files: ["app.tsx"],
}, null, 2));

/* tsc type-checks even when only transpiling. Type errors are expected in a
   plain-JS codebase and do not block emit; only a missing output matters. */
try {
  execSync("tsc -p tsconfig.json", { cwd: tmp, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(tmp, "app.js"))) {
    console.error(String(e.stdout || "").split("\n").slice(0, 25).join("\n"));
    throw new Error("tsc produced no output");
  }
  const n = (String(e.stdout || "").match(/error TS/g) || []).length;
  if (n) console.log(`note: ${n} type diagnostics ignored (JS source, emit succeeded)`);
}

/* ---- assets ----
   Faction art, icons and the three webfonts live under assets/, generated
   by tools/assets.py. They are inlined like React is, so the page stays one
   file with no runtime dependency and keeps working offline. */
const ASSETS = path.join(ROOT, "assets");
const MIME = { webp: "image/webp", png: "image/png", woff2: "font/woff2" };
const inline = (dir) => {
  const out = {};
  for (const f of fs.readdirSync(path.join(ASSETS, dir)).sort()) {
    const ext = f.split(".").pop();
    if (!MIME[ext]) continue;
    out[f.replace(/\.[^.]+$/, "")] = `data:${MIME[ext]};base64,` + fs.readFileSync(path.join(ASSETS, dir, f)).toString("base64");
  }
  return out;
};
const art = inline("art");
const icons = inline("icons");
const fonts = inline("fonts");
const assetJs =
  `var FACTION_ART = ${JSON.stringify(art)};\n` +
  `var FACTION_ICON = ${JSON.stringify(icons)};\n`;

/* Weights the app actually sets. Cinzel and JetBrains Mono are variable. */
const FACES = [
  ["Cinzel", "cinzel", "400 900"],
  ["Chakra Petch", "chakra-400", "400"],
  ["Chakra Petch", "chakra-500", "500"],
  ["Chakra Petch", "chakra-600", "600"],
  ["Chakra Petch", "chakra-700", "700"],
  ["JetBrains Mono", "jetbrains", "100 800"],
];
const fontCss = FACES.map(([family, key, weight]) => {
  if (!fonts[key]) throw new Error(`assets/fonts/${key}.woff2 missing — run tools/assets.py`);
  return `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(${fonts[key]}) format('woff2'); }`;
}).join("\n");

let app = fs.readFileSync(path.join(tmp, "app.js"), "utf8").replace(/^"use strict";\s*/, "");
app = assetJs + app;
fs.writeFileSync(path.join(ROOT, "tools", "app.compiled.js"), app);   // used by the tests
fs.rmSync(tmp, { recursive: true, force: true });

const react = fs.readFileSync(path.join(ROOT, "vendor", "react.js"), "utf8");
const reactDom = fs.readFileSync(path.join(ROOT, "vendor", "react-dom.js"), "utf8");

/* ---- page ---- */
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Extracomputer</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="description" content="A Twilight Imperium IV table console: faction draft, game tracker and archive.">
<meta name="theme-color" content="#04060d">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Extracomputer">
<meta name="mobile-web-app-capable" content="yes">
<link rel="apple-touch-icon" sizes="180x180" href="icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="icon.png">
<style>
${fontCss}
  html, body { margin: 0; padding: 0; height: 100%; background: #04060d; overscroll-behavior: none; }
  body { -webkit-text-size-adjust: 100%; }
  #boot { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
          color: #8a6d2e; font: 600 11px/1 -apple-system, system-ui, sans-serif;
          letter-spacing: .34em; text-transform: uppercase; }
</style>
</head>
<body>
<div id="root"></div>
<div id="boot">Extracomputer</div>

<script>
/* Persistence. Inside Claude the host provides window.storage; standalone
   we back it with localStorage, falling back to memory if that is blocked
   (Safari private browsing throws on write). */
(function () {
  if (window.storage) return;
  var P = "ti4:", mem = {}, ok = true;
  try { localStorage.setItem(P + "probe", "1"); localStorage.removeItem(P + "probe"); }
  catch (e) { ok = false; }
  var get = function (k) { return ok ? localStorage.getItem(P + k) : (k in mem ? mem[k] : null); };
  var set = function (k, v) { if (ok) localStorage.setItem(P + k, v); else mem[k] = v; };
  var del = function (k) { if (ok) localStorage.removeItem(P + k); else delete mem[k]; };
  window.storage = {
    get: function (k) { var v = get(k); return Promise.resolve(v === null ? null : { key: k, value: v, shared: false }); },
    set: function (k, v) { try { set(k, v); } catch (e) {} return Promise.resolve({ key: k, value: v, shared: false }); },
    delete: function (k) { try { del(k); } catch (e) {} return Promise.resolve({ key: k, deleted: true, shared: false }); },
    list: function (prefix) {
      var keys = [];
      if (ok) { for (var i = 0; i < localStorage.length; i++) { var kk = localStorage.key(i);
        if (kk.indexOf(P) === 0) { var bare = kk.slice(P.length); if (!prefix || bare.indexOf(prefix) === 0) keys.push(bare); } } }
      else { for (var m in mem) if (!prefix || m.indexOf(prefix) === 0) keys.push(m); }
      return Promise.resolve({ keys: keys, prefix: prefix, shared: false });
    }
  };
})();

/* Installable on Android and desktop Chrome too. iOS uses the meta tags above. */
(function () {
  try {
    var m = { name: "Extracomputer", short_name: "Extracomputer", display: "standalone",
              background_color: "#04060d", theme_color: "#04060d", start_url: ".", scope: ".",
              orientation: "any",
              icons: [{ src: "icon.png", sizes: "180x180", type: "image/png", purpose: "any" }] };
    var l = document.createElement("link");
    l.rel = "manifest";
    l.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: "application/manifest+json" }));
    document.head.appendChild(l);
  } catch (e) {}
})();
</script>

<script>${react}</script>
<script>${reactDom}</script>
<script>
${app}
var boot = document.getElementById("boot");
try {
  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Extracomputer));
  if (boot) boot.remove();
} catch (err) {
  if (boot) boot.textContent = "Failed to start: " + err.message;
  throw err;
}
</script>
</body>
</html>
`;

if (CHECK) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (current === html) {
    console.log(`index.html is up to date with src/app.jsx (${(html.length / 1024).toFixed(0)}KB)`);
  } else {
    console.error("index.html is STALE — run: node tools/build.js");
    process.exit(1);
  }
} else {
  fs.writeFileSync(OUT, html);
  console.log(`wrote index.html ${(html.length / 1024).toFixed(0)}KB`);
}
