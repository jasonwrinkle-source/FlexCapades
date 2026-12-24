// Batch 4 appropriateness (Jason rulings 2026-12-20): A/B/C wholesale,
// D1 broaden Quadrivium, D2 fixed-budget shares + separate governance,
// D3 purpose/performance/readiness distinct, D4 Energy separated,
// D5 Universes distinct claims with explicit evidence-insufficient.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const topics = new Map();
const counts = {};
for (const name of ['theoricapades', 'expericapades', 'mattercapades', 'quantacapades']) {
  const data = JSON.parse(read('app/data/skins/' + name + '.json'));
  let n = 0;
  for (const cat of data.categories) for (const t of cat.topics || []) {
    assert(!topics.has(t.id), t.id);
    topics.set(t.id, t); n++;
    assert.deepEqual(Object.keys(t.research), t.poles.map(p => p.key), t.id + ' research keys');
  }
  counts[name] = n;
  for (const s of Object.values(data.samples)) {
    assert(s.emblem);
    assert.equal(s.count, Object.keys(s.payload.ratings).length);
    for (const [id, r] of Object.entries(s.payload.ratings)) {
      assert(topics.has(id), id);
      if (r && typeof r === 'object') for (const flank of ['advocacy', 'receptivity']) {
        if (!r[flank]) continue;
        for (const k of Object.keys(r[flank]))
          if (k !== 'intensity' && k !== 'line')
            assert(topics.get(id).poles.some(p => p.key === k), id + ' stale pole ' + k);
      }
    }
  }
}
assert.deepEqual(counts, { theoricapades: 72, expericapades: 74, mattercapades: 76, quantacapades: 75 });
// Retired duplicates gone; survivors kept.
for (const id of ['xth0032', 'xth0021', 'xex0017', 'xex0026']) assert(!topics.has(id), id + ' retired');
for (const id of ['xth0004', 'xth0012', 'xex0018', 'xex0050', 'xqa0027', 'xqa0070']) assert(topics.has(id), id + ' kept');
// D1 broadened; D2 budget line + governance topic; D4 separated; D5 claims.
assert.deepEqual(topics.get('xth0013').poles.map(p => p.key).slice(-2), ['logic-foundations', 'probability']);
assert.equal(topics.get('xex0032').widget, 'trilinear-line');
assert(topics.has('xex0076'), 'governance separate');
assert.deepEqual(topics.get('xma0012').poles.map(p => p.key), ['fusion', 'fission', 'renewables']);
for (const id of ['xma0073', 'xma0074', 'xma0075']) assert(topics.has(id), id + ' energy separated');
assert.equal(topics.get('xma0001').name, 'Prototype success metric');
for (const id of ['xqa0016', 'xqa0071', 'xqa0072'])
  assert(topics.get(id).poles.some(p => p.key.startsWith('evidence-insufficient')), id + ' explicit insufficient');
// Collaboration middle pole is coopetition; decoder exception removed.
assert.deepEqual(topics.get('xex0025').poles.map(p => p.key), ['competition', 'coopetition', 'collaboration']);
for (const f of ['app/js/modules/02o2-stance-scales.js', 'app/js/modules/06c1a-import-result.js', 'app/js/modules/06c1b-import-migrations.js', 'app/js/modules/06c1c-apply-ratings.js', 'app/js/modules/06c1d-ingest-dispatch.js'])
  assert(!read(f).includes('"xex0025" ==='), f + ' decoder exception removed');
// Migration archives superseded, preserves A/K, idempotent at new version.
const store = (read('app/js/modules/09a-profile-storage-migrations.js') + read('app/js/modules/09b-profile-storage-live.js') + read('app/js/modules/09c-profile-storage-menu.js'));
assert.match(store, /PROFILE_STORAGE_VERSION = 18/);
const ctx = { PROFILE_STORAGE_VERSION: 18 };
vm.runInNewContext(store.slice(store.indexOf('function migrateStoredProfilePayload'),
  store.indexOf('function readStoredProfilePayload')), ctx);
const prior = { advocacy: { fusion: 80 } };
const p = { taxonomyVersion: '2026-12-20.1',
  ratings: { xma0012: prior, xex0022: 40, xqa0070: 10, xth0032: 70 },
  notes: { xqa0016: ['old'] } };
const out = ctx.migrateStoredProfilePayload({ v: 17, profiles: { p: { data: p } } });
assert.equal(out.v, 18);
assert.deepEqual(p.ratings, { xex0022: 40, xqa0070: 10 });
assert.equal(p.taxonomyVersion, '2026-12-20.2');
assert.deepEqual(p.droppedKeys.find(r => r.key === 'xma0012').value, prior);
assert(p.droppedKeys.some(r => r.key === 'xth0032'));
p.ratings.xma0012 = 42;
ctx.sxMigrateBatch4(p, [], p.droppedKeys);
assert.equal(p.ratings.xma0012, 42, 'post-batch rating survives');
// MCP archive list matches the 54 superseded topics.
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const php = read('site-tree/public_html/mcp-server/lib.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-oauth.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-setup.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-sync.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-host.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-ratings.php');
assert.match(php, /CAP_TAXONOMY_VERSION = '2026-12-20\.2'/);
const block = php.slice(php.indexOf('const CAP_BATCH4_ARCHIVED_TOPICS'),
  php.indexOf('function cap_is_archived_batch4_row'));
assert.equal(block.match(/x[a-z]{2}\d{4}/g).length, 54);
assert.match(php, /cap_is_archived_batch4_row\(\$row\)/);
console.log('batch4-appropriateness: PASS');
