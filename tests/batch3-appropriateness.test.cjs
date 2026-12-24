const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = p => fs.readFileSync(require('node:path').join(__dirname, '..', p), 'utf8');
const archive = JSON.parse(read('docs/collaboration/RESEARCH/2026-12-19-batch3-rollback.json'));
const topics = {}, samples = {};
for (const skin of ['dance','simul','chem','praxi']) {
  const data = JSON.parse(read('app/data/skins/' + skin + 'capades.json'));
  for (const c of data.categories) for (const group of [c,...(c.subcategories || [])])
    for (const t of [...(group.parentTopics || []),...(group.topics || [])]) {
      assert.ok(!topics[t.id], t.id);
      topics[t.id] = t;
    }
  for (const [key,sample] of Object.entries(data.samples)) {
    samples[skin+'/'+key] = sample.payload.ratings;
    assert.equal(sample.count, Object.keys(sample.payload.ratings).length);
    assert.equal(sample.payload.taxonomyVersion, archive.taxonomyVersion);
  }
}
const held = ['xsi0011','xch0035','xch0036','xpr0002','xpr0021'];
const keep = 'xda0050 xsi0003 xsi0032 xsi0078 xch0004 xch0007 xch0039 xpr0015 xpr0034 xpr0040 xpr0045 xpr0056 xpr0067'.split(' ');
const changed = Object.keys(archive.topics);
assert.equal(changed.length, 41);
const prior = [...Object.values(archive.topics), ...held.concat(keep).map(id=>topics[id])];
assert.equal(new Set(prior.map(t=>t.id)).size,59);
const reasons = t => Object.values(t.research).flatMap(p=>p.reasonList);
assert.equal(prior.flatMap(reasons).length,563);
assert.equal(Object.keys(archive.routes).length,45);
for (const [id,route] of Object.entries(archive.routes)) {
  assert.equal(route.status,'held');
  assert.ok(held.includes(route.topic));
  assert.ok(topics[route.topic].research[route.pole].reasonList.some(r=>r.id===id));
}
const added = 'xda0087 xda0088 xda0089 xsi0081 xsi0082 xch0077 xch0078 xch0079'.split(' ');
for (const id of [...changed,...added]) {
  const t=topics[id];
  if (t.poles) assert.deepEqual(t.poles.map(p=>p.key), Object.keys(t.research), id);
  for (const r of reasons(t)) assert.ok(r.id.startsWith('R:'+id+':'),r.id);
  for (const ratings of Object.values(samples)) assert.ok(!(id in ratings),id);
}
assert.equal(Object.values(archive.samples).flatMap(Object.keys).length,522);
for (const id of ['xda0044','xda0045']) {
  assert.equal(topics[id].widget,'linear-sliders');
  assert.ok(!topics[id].type);
  assert.deepEqual(Object.keys(topics[id].research),['left','right']);
  assert.deepEqual(reasons(topics[id]).map(r=>r.text),reasons(archive.topics[id]).map(r=>r.text));
}
assert.equal(topics.xpr0033.poles[1].key,'coding-and-prediction');
assert.equal(topics.xda0049.type,'give_receive');
assert.deepEqual(['xch0026','xch0077','xch0078'].flatMap(id=>Object.keys(topics[id].research)),
  ['acid','base','nucleophile','electrophile','reductant','oxidant']);
const js = file=>read('app/js/modules/'+file+'.js');
const metrics=(js('05b1aa-sync-metrics-normalize-pole-match')+js('05b1ab-sync-metrics-group-play-reveal'));
const meta=vm.runInNewContext('('+metrics.slice(metrics.indexOf('function sxMeta('),metrics.indexOf('window.__sxMeta')).trim()+')',{sxNodeById:id=>topics[id]});
assert.equal(meta('xch0022',[]),null);
assert.equal(meta('xch0026',[]),topics.xch0026);
const about=(js('06d3a-profile-about-projection') + js('06d3b-local-sample-details'));
assert.match(about,/topicAllowed = cid => cid !== "xch0022"/);
const ingest=(js('06c1a-import-result')+js('06c1b-import-migrations')+js('06c1c-apply-ratings')+js('06c1d-ingest-dispatch'));
const line=vm.runInNewContext('('+ingest.slice(ingest.indexOf('function importDroppedLine('),ingest.indexOf('function showImportResultDialog(')).trim()+')');
const store=(js('09a-profile-storage-migrations')+js('09b-profile-storage-live')+js('09c-profile-storage-menu'));
const ctx={PROFILE_STORAGE_VERSION:16};
vm.runInNewContext(store.slice(store.indexOf('function migrateStoredProfilePayload'),store.indexOf('function readStoredProfilePayload')),ctx);
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const php=read('site-tree/public_html/mcp-server/lib.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-oauth.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-setup.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-sync.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-host.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-ratings.php');
const block=php.slice(php.indexOf('const CAP_BATCH3_ARCHIVED_TOPICS'),php.indexOf('function cap_is_archived_batch3_row'));
assert.deepEqual(block.match(/x[a-z]{2}\d{4}/g).sort(),changed.sort());
assert.ok(php.includes('if (cap_is_archived_batch3_row($row)) continue;'));
assert.ok((js('06c1a-import-result')+js('06c1b-import-migrations')+js('06c1c-apply-ratings')+js('06c1d-ingest-dispatch')).includes('window.SX.sxMigrateBatch3(e, parked, dropped)'));
assert.ok((js('05ca-share-qr-codec')+js('05cb-share-export-card')).includes('sxTaxonomyVersion < "2026-12-19.1"'));
for (const id of changed) {
  const p={taxonomyVersion:'2026-12-17.4',ratings:{[id]:0,xpr0067:11,xpr0021:22},actualRatings:{[id]:{give:50}},
    notes:{[id]:['prior']},conversationHistory:{entries:[{topic:id}],fatigue:{[id]:1}}};
  const original=structuredClone(p), dropped=[];
  ctx.sxMigrateBatch3(p,[],dropped);
  assert.deepEqual(p.ratings,{xpr0067:11,xpr0021:22});
  assert.equal(dropped.length,5);
  assert.equal(dropped[0].value,0);
  assert.match(line(dropped[0]),/previous version archived/);
  const out=ctx.migrateStoredProfilePayload({v:15,profiles:{one:{data:original}}});
  assert.equal(out.v,16);
  assert.deepEqual(Array.from(original.droppedKeys),dropped);
  p.ratings[id]=42;
  ctx.sxMigrateBatch3(p,[],dropped);
  assert.equal(p.ratings[id],42);
  assert.equal(dropped.length,5);
}
for (const [key,saved] of Object.entries(archive.samples)) {
  const before={...samples[key],...saved}, p={sampleProfile:true,ratings:structuredClone(before)}, dropped=[];
  ctx.sxMigrateBatch3(p,[],dropped);
  assert.deepEqual(p.ratings,samples[key]);
  for (const record of dropped) p.ratings[record.key]=record.value;
  assert.deepEqual(p.ratings,before);
}
console.log('Batch 3 migration, holds, sample rollback and scoring exclusions passed');
const scoring = {};
vm.runInNewContext(metrics.slice(metrics.indexOf('function sxPoleMatch('),metrics.indexOf('function sxGroupEnemy(')),scoring);
for (const id of ['xda0044','xda0045']) {
  const m=meta(id,[]);
  assert.equal(scoring.sxPoleMatch(m,{left:100},{right:100}).cross,0);
  assert.equal(scoring.sxPoleMatch(m,{left:100,right:0},{left:100,right:0}).straight,1);
}
