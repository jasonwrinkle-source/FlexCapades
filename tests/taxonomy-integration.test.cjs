const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const plan = fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-taxonomy-integration-plan.md'),
  'utf8',
);

// Revised owner contract: ordinary + considering reasons share by default
// under Veil/egress; considering is not endorsement/receptivity; explicit
// historical privacy survives the default change; no extra controls.
for (const phrase of [
  'ordinary sharing by default under',
  'considering\nreasons also share by default',
  'never be counted as endorsement or used to\ninfer receptivity',
  'Previously explicitly private records remain private',
  'No additional\ndisclosure controls',
  'existing-topic reusable canonical sharing is **abandoned as-is**',
  'Chem+Matter pilot with one new question is separate and remains unruled',
]) {
  assert.ok(plan.includes(phrase), `plan missing contract phrase: ${phrase}`);
}

let totalPoles = 0;
let totalReasons = 0;
for (const [skin, poles, reasons] of [
  ['poliscapades', 333, 708],
  ['sexcapades', 730, 1460],
]) {
  const data = JSON.parse(fs.readFileSync(path.join(root, `app/data/skins/${skin}.json`), 'utf8'));
  let skinPoles = 0;
  let skinReasons = 0;
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.research && typeof node.research === 'object') {
      for (const pole of Object.values(node.research)) {
        if (!pole || !Array.isArray(pole.reasonList)) continue;
        skinPoles += 1;
        for (const reason of pole.reasonList) {
          skinReasons += 1;
          assert.equal(reason.source, 'research');
          assert.ok(
            Object.keys(reason).every((key) => ['id', 'text', 'source', 'weighable'].includes(key)),
            `non-canonical user-state field in ${reason.id}`,
          );
          assert.ok(!seen.has(reason.id), `duplicate ${reason.id}`);
          seen.add(reason.id);
        }
      }
    }
    for (const value of Object.values(node)) walk(value);
  };
  walk(data);
  assert.equal(skinPoles, poles, `${skin} poles`);
  assert.equal(skinReasons, reasons, `${skin} reasons`);
  totalPoles += skinPoles;
  totalReasons += skinReasons;
}
assert.equal(totalPoles, 1063);
assert.equal(totalReasons, 2168);

// Structural validator passes; strict-source remains the documented drift gate.
execFileSync('python3', [
  'packaging-scripts/taxonomy-integration.py',
  'validate',
  '--base-ref',
  'origin/main',
], { cwd: root, stdio: 'pipe' });

console.log('taxonomy integration reasonList + revised sharing contract tests passed');
