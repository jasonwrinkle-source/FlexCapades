const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = path => fs.readFileSync(path,'utf8');
const js = file => read('app/js/modules/'+file+'.js');
const version = '2026-12-20.1';
const record = JSON.parse(read('docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json')).batch6Appropriateness20261220;
const topics = new Map();
for (const name of ['linguacapades','techcapades','oikoscapades','vocapades','fastcapades','flexcapades','philoscapades']) {
  const data = JSON.parse(read('app/data/skins/'+name+'.json'));
  function walk(group) {
    for (const t of [...(group.parentTopics||[]),...(group.topics||[])]) {
      assert(!topics.has(t.id),t.id);
      topics.set(t.id,t);
      if (!record.added.includes(t.id) && !record.superseded.includes(t.id)) continue;
      assert.deepEqual(t.poles.map(p=>p.key),Object.keys(t.research),t.id);
      assert.equal(t.question,t.hovertip.issue);
      assert.equal(t.hovertip.poles.length,t.poles.length,t.id);
      for(const [key,p] of Object.entries(t.research)) {
        assert(p.reasonList.length);
        for(const r of p.reasonList) assert(r.id.startsWith('R:'+t.id+':'+key+'#'),r.id);
      }
    }
    (group.subcategories||[]).forEach(walk);
  }
  data.categories.forEach(walk);
  for (const s of Object.values(data.samples)) {
    assert(s.emblem);
    assert.equal(s.payload.taxonomyVersion,version);
    assert.equal(Object.keys(s.payload.ratings).length,s.count);
    for(const id of Object.keys(s.payload.ratings)) {
      if(record.superseded.includes(id)) assert(topics.has(id),id);
    }
  }
}
assert.equal(topics.size,273); // +21 Tech Everyday tools topics (2026-12-20)
assert.equal(record.superseded.length,66);
assert.equal(record.added.length,7);
for(const id of record.added) assert(topics.has(id),id);
for(const id of 'xfl0019 xfl0027 xfl0028 xfl0024 xvo0036 xvo0038 xph0002 xfa0033'.split(' ')) assert(!topics.has(id));
assert(topics.get('xvo0018').summaryOnly);
const store=(js('09a-profile-storage-migrations')+js('09b-profile-storage-live')+js('09c-profile-storage-menu')), ctx={PROFILE_STORAGE_VERSION:17};
vm.runInNewContext(store.slice(store.indexOf('function migrateStoredProfilePayload'),store.indexOf('function readStoredProfilePayload')),ctx);
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const php=read('site-tree/public_html/mcp-server/lib.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-oauth.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-setup.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-sync.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms-host.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-ratings.php');
assert.deepEqual(php.slice(php.indexOf('const CAP_BATCH6_ARCHIVED_TOPICS'),php.indexOf('function cap_batch6_reading')).match(/x[a-z]{2}\d{4}/g).sort(),[...record.superseded].sort());
for (const id of record.superseded) {
  const prior={advocacy:{left:-30},receptivity:{right:76}};
  const p={taxonomyVersion:'2026-12-19.1',ratings:{[id]:prior,xvo0012:0,xtr0001:90},actualRatings:{[id]:0},notes:{[id]:['old']}};
  const out=ctx.migrateStoredProfilePayload({v:16,profiles:{p:{data:p}}});
  assert.equal(out.v,17);
  assert.deepEqual(p.ratings,{xvo0012:0,xtr0001:90});
  assert.equal(p.droppedKeys.length,3);
  assert.deepEqual(p.droppedKeys.find(r=>r.section==='ratings').value,prior);
  p.ratings[id]=42;
  ctx.sxMigrateBatch6(p,[],p.droppedKeys);
  assert.equal(p.ratings[id],42);
}
const mixed={ratings:{xfl0023:{advocacy:{'dont-care':90,'own-server':-25,intensity:90}},xfl0026:{advocacy:{line:50}}}};
const dropped=[];
ctx.sxMigrateBatch6(mixed,[],dropped);
assert.equal(dropped.length,2);
assert.equal(mixed.ratings.xfl0023.advocacy.intensity,25);
assert(!('dont-care' in mixed.ratings.xfl0023.advocacy));
assert(!mixed.ratings.xfl0026);
const metrics=(js('05b1aa-sync-metrics-normalize-pole-match')+js('05b1ab-sync-metrics-group-play-reveal'));
const meta=vm.runInNewContext('('+metrics.slice(metrics.indexOf('function sxMeta('),metrics.indexOf('window.__sxMeta')).trim()+')',{sxNodeById:id=>topics.get(id)});
topics.set('synthetic',{summaryOnly:true});
assert.equal(meta('synthetic',[]),null);
assert.equal(meta('xvo0018',[]),null);
assert(meta('xvo0012',[]));
const r=js('10h3-sentinel-receipt')+js('10h-sentinel-room'); // seam 4: own export receipt moved out
const receipt={};
vm.runInNewContext(r.slice(r.indexOf('function receiptNum('),r.indexOf('function roomTopicList(')),receipt);
const opts={skin:'flexcapades',topics:[{id:'xfl0026',rating:50},{id:'xfl0029'}],config:{order:['a','b']}};
const before=structuredClone(opts);
const result=receipt.buildOwnReceipt(opts);
assert.equal(result.rated,1);
assert.match(result.text,/advisory: xfl0026 .*Jason/);
assert(!result.text.includes('xfl0029'));
assert.deepEqual(opts,before);
assert.match(read('site-tree/public_html/mcp-server/mcp-helpers-lib.php'),/advisory: For Jason to review/);
