const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const plan = fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-taxonomy-integration-plan.md'),
  'utf8',
).replace(/\r\n/g, '\n');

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

// Reconcile-forward (owner ruling 2026-12-06): the freeze snapshot is the
// source of truth for research text; the reconciliation record is the
// source of truth for reconciled reasonLists and pending adjudications.
const snapshot = JSON.parse(fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-freeze-snapshot.json'),
  'utf8',
));
const record = JSON.parse(fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json'),
  'utf8',
));
const addedCount = Object.values(record.added).reduce((n, v) => n + v.length, 0);
// Added reasons are counted per skin: the Polis expectation uses only Polis
// additions. Sex additions are offset by Sex retirements (tombstoned IDs),
// so the Sex total is unchanged by adjudication; the tombstone list is the
// record of retired IDs (never reused).
const addedBySkin = { poliscapades: 0, sexcapades: 0 };
for (const [key, list] of Object.entries(record.added)) {
  const tid = key.split('|')[0];
  addedBySkin[tid.startsWith('xpo') ? 'poliscapades' : 'sexcapades'] += list.length;
}
const retiredCount = (record.tombstoned || []).length;
// Retirements are counted per skin too: a tombstoned ID removes one reason
// from that skin's total. (All tombstones so far are Sex; Polis had none.)
const retiredBySkin = { poliscapades: 0, sexcapades: 0 };
for (const t of record.tombstoned || []) {
  const tid = (t.pole || t.id || '').split('|')[0];
  retiredBySkin[tid.startsWith('xpo') ? 'poliscapades' : 'sexcapades'] += 1;
}

let totalPoles = 0;
let totalReasons = 0;
for (const [skin, poles, reasons] of [
  ['poliscapades', 372, // 333 -> 372 unified grounding + Batch A/B/C geometry integration (2026-12-16: 111 -> 117 topics)
     1214], // 1143 -> 1214 unified grounding (Slices 1-7B-2) + geometry migration (2026-12-16)
  ['sexcapades', 777, // Profile labels + gap topics (Jason rulings 2026-12-17): 378 category topics/741 poles + 12 unchanged parentTopics/36 poles
     1746], // 1638 category reasons + 108 parentTopic reasons; was 786/1764 at Batch 1 (re-frozen 2026-12-17)
]) {
  const data = JSON.parse(fs.readFileSync(path.join(root, `app/data/skins/${skin}.json`), 'utf8'));
  let skinPoles = 0;
  let skinReasons = 0;
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.research && typeof node.research === 'object') {
      for (const [poleKey, pole] of Object.entries(node.research)) {
        if (!pole || typeof pole !== 'object') continue;
        // Hash linkage: any research-text change without a matching
        // reasonList reconciliation fails here, because the frozen
        // per-pole hash no longer matches the live text.
        if (typeof pole.reasons === 'string' && node.id) {
          // Scene Session rename (2026-12-20): flexcapades display/reason
        // text renamed Sentinel -> Session; freeze records stay historical,
        // so compare against the pre-rename wording. Flex had no original
        // "Session" wording, so the reverse map is exact.
        const unrename = (s) => skin === 'flexcapades'
          ? s.replace(/Scene Session/g, 'Scene Sentinel')
             .replace(/\bSession\b/g, 'Sentinel')
          : s;
        const digest = crypto.createHash('sha256').update(unrename(pole.reasons), 'utf8').digest('hex');
          assert.equal(
            digest,
            snapshot.skins[skin].poles[`${node.id}|${poleKey}`],
            `${skin} ${node.id}|${poleKey} research text changed since freeze`,
          );
        }
        if (!Array.isArray(pole.reasonList)) continue;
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
assert.equal(totalPoles, 1149); // 372 Polis (2026-12-16 unified integration) + 777 Sex (profile labels + gap topics, 2026-12-17)
assert.equal(totalReasons, 2960); // 1214 Polis (2026-12-16 unified integration) + 1746 Sex (profile labels + gap topics)

// Every Stage-1 reason ID survives reconciliation (version, don't rewrite):
// added reasons continue the pole's numbering beyond the Stage-1 count.
for (const [key, list] of Object.entries(record.poles)) {
  const ids = new Set(list.map((r) => r.id));
  assert.equal(ids.size, list.length, `${key} duplicate ids after reconcile`);
  const addedHere = (record.added[key] || []).length;
  const oldCount = list.length - addedHere;
  for (const reason of record.added[key] || []) {
    const n = Number(reason.id.split('#')[1]);
    assert.ok(n > oldCount, `${reason.id} does not continue Stage-1 numbering`);
    assert.ok(ids.has(reason.id), `${reason.id} missing from skin reasonList`);
  }
}

const { pythonBin } = require('./helpers/shared.cjs');
// Structural validator passes (base-ref invariance is checked in the
// tooling run against the stage-1 base, not against a moved main).
execFileSync(pythonBin(), [
  'packaging-scripts/taxonomy-integration.py',
  'validate',
  '--base-ref',
  'none',
], { cwd: root, stdio: 'pipe' });

// Hash linkage + reconciled coverage, enforced by the tooling.
execFileSync(pythonBin(), [
  'packaging-scripts/taxonomy-integration.py',
  'check-links',
], { cwd: root, stdio: 'pipe' });

// ReasonList for the remaining 23 skins (owner commission 2026-12-06,
// hold lifted ~22:39 CST): split from frozen current text, so the freeze
// hash must match live text exactly and the record is the source of truth
// for the split. Any later research-text edit without a matching
// reasonList change fails here.
const snapshot23 = JSON.parse(fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-freeze-snapshot.json'),
  'utf8',
));
const record23 = JSON.parse(fs.readFileSync(
  path.join(root, 'docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json'),
  'utf8',
));
let totalPoles23 = 0;
let totalReasons23 = 0;
for (const [skin, counts] of Object.entries(record23.skins)) {
  const data = JSON.parse(fs.readFileSync(path.join(root, `app/data/skins/${skin}.json`), 'utf8'));
  let skinPoles = 0;
  let skinReasons = 0;
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.research && typeof node.research === 'object') {
      for (const [poleKey, pole] of Object.entries(node.research)) {
        if (!pole || typeof pole !== 'object' || typeof pole.reasons !== 'string') continue;
        // Post-freeze topics (Tech Everyday tools xte0041+, 2026-12-20)
        // are not in the freeze23 snapshot; the freeze guards only
        // poles it recorded.
        if (!(`${node.id}|${poleKey}` in snapshot23.skins[skin].poles)) continue;
        // Scene Session rename (2026-12-20): flexcapades display/reason
        // text renamed Sentinel -> Session; freeze records stay historical,
        // so compare against the pre-rename wording. Flex had no original
        // "Session" wording, so the reverse map is exact.
        const unrename = (s) => skin === 'flexcapades'
          ? s.replace(/Scene Session/g, 'Scene Sentinel')
             .replace(/\bSession\b/g, 'Sentinel')
          : s;
        const digest = crypto.createHash('sha256').update(unrename(pole.reasons), 'utf8').digest('hex');
        assert.equal(
          digest,
          snapshot23.skins[skin].poles[`${node.id}|${poleKey}`],
          `${skin} ${node.id}|${poleKey} research text changed since freeze23`,
        );
        assert.ok(Array.isArray(pole.reasonList), `${skin} ${node.id}|${poleKey} missing reasonList`);
        skinPoles += 1;
        assert.deepEqual(
          pole.reasonList.map((r) => ({ ...r, text: unrename(r.text) })),
          record23.poles[`${skin}|${node.id}|${poleKey}`],
          `${skin} ${node.id}|${poleKey} reasonList differs from record23`,
        );
        for (const reason of pole.reasonList) {
          skinReasons += 1;
          assert.equal(reason.source, 'research');
          assert.ok(
            Object.keys(reason).every((key) => ['id', 'text', 'source', 'weighable'].includes(key)),
            `non-canonical field in ${reason.id}`,
          );
          assert.ok(!seen.has(reason.id), `duplicate ${reason.id}`);
          seen.add(reason.id);
        }
      }
    }
    for (const value of Object.values(node)) walk(value);
  };
  walk(data);
  assert.equal(skinPoles, counts.poles, `${skin} poles23`);
  assert.equal(skinReasons, counts.reasons, `${skin} reasons23`);
  totalPoles23 += skinPoles;
  totalReasons23 += skinReasons;
}
assert.equal(totalPoles23, 4067); // Batch 4, 2026-12-20
assert.equal(totalReasons23, 13073); // Batch 4, 2026-12-20

console.log('taxonomy integration reasonList + revised sharing contract tests passed');
