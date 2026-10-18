/* Runs every scenario, each in its own process, plus the geometry suite.
     node tools/test.js            all
     node tools/test.js ring dial  just those */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIR = path.join(__dirname, 'scenarios');
const want = process.argv.slice(2);
const names = (want.length ? want : fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => f.replace(/\.js$/, '')).sort());

let fails = 0, passes = 0;
for (const n of names) {
  const file = path.join(DIR, n + '.js');
  if (!fs.existsSync(file)) { console.log(`FAIL ${n} -> no such scenario`); fails++; continue; }
  try {
    const out = execFileSync('node', [file], { encoding: 'utf8', timeout: 120000 });
    process.stdout.write(out);
    passes += (out.match(/^PASS/gm) || []).length;
    fails += (out.match(/^FAIL/gm) || []).length;
  } catch (e) {
    const out = String(e.stdout || '');
    process.stdout.write(out);
    passes += (out.match(/^PASS/gm) || []).length;
    const f = (out.match(/^FAIL/gm) || []).length;
    fails += f || 1;
    if (!f) console.log(`FAIL ${n} -> ${String(e.message).split('\n')[0]}`);
  }
}
/* The crest draws each sigil inside a hex plate. A glyph poking through the
   plate edge is invisible to a headless render, so it gets a geometry check
   of its own. Skipped silently where python is unavailable. */
if (!want.length) {
  try {
    const out = execFileSync('python3', [path.join(__dirname, 'sigilfit.py'), '--strict'], { encoding: 'utf8' });
    const line = out.trim().split('\n').pop();
    console.log('PASS ' + line.replace(/^all fit; /, 'every sigil fits its crest plate; '));
    passes++;
  } catch (e) {
    if (e.code === 'ENOENT') console.log('  (sigil fit check skipped: no python3)');
    else { process.stdout.write(String(e.stdout || '')); console.log('FAIL a sigil overflows its crest plate'); fails++; }
  }
}

console.log(fails === 0 ? `\n${passes} assertions, ALL GREEN` : `\n${passes} passed, ${fails} FAILED`);
process.exit(fails ? 1 : 0);
