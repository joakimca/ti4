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
const crypto = require("crypto");
const { execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "app.jsx");
const OUT = path.join(ROOT, "index.html");
const CHECK = process.argv.includes("--check");

/* ---- compile ---- */
let src = fs.readFileSync(SRC, "utf8");
src = src.replace(
  /^import React,\s*\{[^}]*\}\s*from\s*"react";\s*$/m,
  "const { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } = React;"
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
const mark = inline("brand").mark;
if (!mark) throw new Error("assets/brand/mark.webp missing — run node tools/icon.js");
/* The icon's address changes with its content, so a re-added tile never
   picks up the last one from a cache. */
const iconV = crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, "icon.png"))).digest("hex").slice(0, 8);
const assetJs =
  `var BRAND_MARK = ${JSON.stringify(mark)};\n` +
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
/* tsc emits something even for source it cannot parse. Never ship that. */
try { new (require("vm").Script)(app, { filename: "app.compiled.js" }); }
catch (e) {
  console.error("BUILD FAILED: src/app.jsx does not parse, index.html left alone\n" + e.stack.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
}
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
<link rel="apple-touch-icon" sizes="180x180" href="icon.png?v=${iconV}">
<link rel="icon" type="image/png" sizes="180x180" href="icon.png?v=${iconV}">
<style>
${fontCss}
  html, body { margin: 0; padding: 0; height: 100%; background: #04060d; overscroll-behavior: none; }
  body { -webkit-text-size-adjust: 100%; }
  /* The first thing seen: Mecatol waking up. Once the app has drawn itself
     underneath, the camera flies through the hex. It never takes a tap, so
     it costs nobody any time. */
  #boot { position: fixed; inset: 0; z-index: 90; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 26px;
          background: #04060d; pointer-events: none; color: #b39350; font: 600 11px/1 -apple-system, system-ui, sans-serif;
          letter-spacing: .34em; text-transform: uppercase; text-indent: .34em; }
  #boot img { width: 150px; height: 150px; animation: boot-in 700ms cubic-bezier(.16,1,.3,1) both; }
  @keyframes boot-in { from { opacity: 0; transform: scale(.82); } }
  @media (prefers-reduced-motion: reduce) { #boot img { animation: none; } }
</style>
</head>
<body>
<div id="root"></div>
<div id="boot"><img src="${mark}" alt=""><span>Extracomputer</span></div>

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
              background_color: "#04060d", theme_color: "#04060d", start_url: location.href.split(/[?#]/)[0], scope: new URL(".", location.href).href,
              orientation: "any",
              icons: [{ src: new URL("icon.png?v=${iconV}", location.href).href, sizes: "180x180", type: "image/png" },
                      { src: new URL("icon-512.png?v=${iconV}", location.href).href, sizes: "512x512", type: "image/png", purpose: "any" },
                      { src: new URL("icon-512.png?v=${iconV}", location.href).href, sizes: "512x512", type: "image/png", purpose: "maskable" }] };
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
  if (boot) {
    /* Two frames, so the app is on screen underneath; then hold until the
       mark has had half a second, which a slow start has already spent. */
    var lift = function () {
      var still = !boot.animate || matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (still) { boot.remove(); return; }
      boot.children[1].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
      boot.children[0].animate([{ transform: "scale(1)" }, { transform: "scale(9)" }], { duration: 760, easing: "cubic-bezier(.7,0,.84,.3)", fill: "forwards" });
      boot.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 760, fill: "forwards" }).onfinish = function () { boot.remove(); };
      setTimeout(function () { boot.remove(); }, 1500);
    };
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(lift, Math.max(0, 520 - performance.now())); }); });
  }
} catch (err) {
  if (boot) { boot.className = ""; boot.textContent = "Failed to start: " + err.message; }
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
