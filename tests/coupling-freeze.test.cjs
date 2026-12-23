// Gate (Phase 4 coupling freeze, 2026-12-22): the legacy global
// surfaces inventoried in docs/collaboration/COUPLING-INVENTORY.md
// may not grow. Exact name sets and per-name writer files for
// window.__*, globalThis.__* (sentinel bridges), and custom
// window.* globals, plus exact dynamic window["__" + x] site
// counts, must match tests/coupling-inventory.json.
//
// New code rides module deps or window.SX (sanctioned, inventoried
// but not frozen). Retiring a frozen name, or adding a sentinel
// satellite bridge, regenerates the baseline in the same change:
//   node packaging-scripts/coupling-inventory.cjs --write
// Reference counts and reader files are not frozen — reading an
// existing global from a new place is not new coupling surface;
// minting a name or a new writer is.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const { scanCoupling, frozenSlice } =
  require('./helpers/coupling-scan.cjs');

const ROOT = join(__dirname, '..');
const baseline = JSON.parse(
  readFileSync(join(ROOT, 'tests/coupling-inventory.json'), 'utf8'));
const scan = scanCoupling(ROOT);
const now = frozenSlice(scan);

const HINT = 'Route new code through module deps or window.SX. ' +
  'If this change deliberately retires a global or adds a ' +
  'sentinel satellite, regenerate the baseline in the same ' +
  'change: node packaging-scripts/coupling-inventory.cjs --write';

function diffCategory(cat) {
  const before = baseline.frozen[cat];
  const after = now[cat];
  const problems = [];
  for (const name of Object.keys(after)) {
    if (!(name in before)) {
      problems.push(`new frozen-surface name: ${name}`);
    } else if (JSON.stringify(after[name]) !==
        JSON.stringify(before[name])) {
      problems.push(`writer files changed for ${name}: ` +
        `${JSON.stringify(before[name])} -> ` +
        `${JSON.stringify(after[name])}`);
    }
  }
  for (const name of Object.keys(before)) {
    if (!(name in after)) {
      problems.push(`retired/removed name not in baseline update: ${name}`);
    }
  }
  return problems;
}

for (const cat of ['windowDunder', 'globalThisDunder', 'customWindow']) {
  test(`coupling freeze: ${cat} names and writers unchanged`, () => {
    assert.deepEqual(diffCategory(cat), [], HINT);
  });
}

test('coupling freeze: dynamic window["__" + x] sites unchanged', () => {
  assert.deepEqual(now.dynamicDunder, baseline.frozen.dynamicDunder,
    HINT);
});

test('coupling inventory: SX registry is the sanctioned surface', () => {
  // Inventory sanity, not a freeze: SX members exist and the
  // dispatcher mirror list parses. Growth here is expected as
  // legacy globals retire onto SX.
  assert.ok(scan.totals.sxMembers.names > 300);
  assert.ok(scan.totals.registryNames > 200);
  assert.equal(scan.totals.exportsMapKeys, 32);
});
