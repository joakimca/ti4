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
console.log(fails === 0 ? `\n${passes} assertions, ALL GREEN` : `\n${passes} passed, ${fails} FAILED`);
process.exit(fails ? 1 : 0);
