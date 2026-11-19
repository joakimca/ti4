/* Every faction needs its painting and its icon, or a draft reveal shows an
   empty frame. They are inlined by the build, so check what actually shipped. */
const A = require('../scenario');
const fs = require('fs');
const path = require('path');
const { app } = A;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const code = fs.readFileSync(path.join(__dirname, '..', 'app.compiled.js'), 'utf8');
const grab = (name) => {
  const m = code.match(new RegExp(`var ${name} = (\\{[^\\n]*\\});`));
  return m ? JSON.parse(m[1]) : {};
};
const art = grab('FACTION_ART');
const icon = grab('FACTION_ICON');
const ids = app.FACTIONS.map((f) => f.id);
const webp = (uri) => /^data:image\/webp;base64,/.test(uri) && Buffer.from(uri.split(',')[1], 'base64').slice(8, 12).toString() === 'WEBP';

const noArt = ids.filter((id) => !art[id] || !webp(art[id]));
const noIcon = ids.filter((id) => !icon[id] || !webp(icon[id]));
ok(noArt.length === 0, `all ${ids.length} factions have character art (${noArt.join(', ') || 'none missing'})`);
ok(noIcon.length === 0, `and an official icon (${noIcon.join(', ') || 'none missing'})`);
const strays = Object.keys(art).concat(Object.keys(icon)).filter((k) => !ids.includes(k));
ok(strays.length === 0, `no asset is named for a faction that does not exist (${strays.join(', ') || 'none'})`);

const kb = (m) => Object.values(m).reduce((n, u) => n + u.length, 0) * 0.75 / 1024;
ok(kb(art) < 1100 && kb(icon) < 450, `the set stays light enough to inline (${kb(art).toFixed(0)} KB art, ${kb(icon).toFixed(0)} KB icons)`);

const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
ok(!/fonts\.googleapis/.test(html), 'no webfont is fetched from the network');
ok(['Cinzel', 'Chakra Petch', 'JetBrains Mono'].every((f) => html.includes(`font-family: '${f}'`)), 'all three faces are embedded');
process.exit(fails ? 1 : 0);
