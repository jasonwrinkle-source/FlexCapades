// Gate (Jason 2026-12-20 refactor): no silent error swallows in app/js.
// An empty catch must either log via window.SX.sxErrLog or carry a
// justification comment explaining why suppression is correct there.
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const EMPTY_CATCH = /\bcatch\s*(?:\(\s*[A-Za-z_$][\w$]*\s*\))?\s*\{\s*\}/g;
const EMPTY_PROMISE_CATCH =
  /\.catch\(\s*(?:function\s*\([^)]*\)|(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>)\s*\{\s*\}\s*\)/g;

function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...jsFiles(p));
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

const offenders = [];
for (const file of jsFiles('app/js')) {
  const src = readFileSync(file, 'utf8');
  for (const re of [EMPTY_CATCH, EMPTY_PROMISE_CATCH]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src))) {
      const line = src.slice(0, m.index).split('\n').length;
      offenders.push(`${file}:${line}: ${m[0].slice(0, 60)}`);
    }
  }
}

assert.deepEqual(
  offenders,
  [],
  'Empty catches found — log via window.SX.sxErrLog("file:line", e) ' +
    'or add a justification comment inside the catch:\n' + offenders.join('\n')
);
console.log('empty-catches ok: no silent swallows in app/js');
