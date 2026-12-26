require('./helpers/ensure-bundles.cjs');
const fs=require('fs'),assert=require('assert'),path=require('path');
// Citation sidecars (Jason 2026-12-21): parsed from grounding records,
// byte-identical app/hosted copies, ids exist in skin, counts honest,
// design-hypothesis/unverified reasons never cited.
const skins=fs.readdirSync('app/data/skins').filter(f=>f.endsWith('.json'))
  .map(f=>f.replace(/\.json$/,'')).sort();
assert(skins.length>=37,'catalog skins '+skins.length);
// Skin-sync identity: sidecar sets exactly match the skin catalog in
// both homes — no missing, no orphan sidecars.
for(const dir of ['app/data/citations','site-tree/public_html/hosted/data/citations']){
  const sidecars=fs.readdirSync(dir).filter(f=>f.endsWith('.json'))
    .map(f=>f.replace(/\.json$/,'')).sort();
  assert.deepStrictEqual(sidecars,skins,dir+' sidecar set == skin catalog');
}
let tot={reasons:0,cited:0,uncited:0};
for(const skin of skins){
  const a=fs.readFileSync(`app/data/citations/${skin}.json`,'utf8');
  const b=fs.readFileSync(`site-tree/public_html/hosted/data/citations/${skin}.json`,'utf8');
  assert.strictEqual(a,b,skin+' app/hosted citations byte-identical');
  const sc=JSON.parse(a);
  assert.strictEqual(sc.skin,skin); assert.strictEqual(sc.schema,'citations/1');
  const data=JSON.parse(fs.readFileSync(`app/data/skins/${skin}.json`,'utf8'));
  const reasons={};
  (function walk(o){
    if(Array.isArray(o))return o.forEach(walk);
    if(o&&typeof o==='object'){
      if(Array.isArray(o.reasonList))for(const r of o.reasonList)if(r.id)reasons[r.id]=r;
      Object.values(o).forEach(walk);
    }})(data);
  const cited=Object.keys(sc.citations),uncited=new Set(sc.uncited);
  if(sc.counts_verified_against_fresh_skin!==false)
    assert.strictEqual(sc.counts.reasons,Object.keys(reasons).length,skin+' reason count');
  assert.strictEqual(sc.counts.cited,cited.length,skin+' cited count');
  assert.strictEqual(sc.counts.uncited,uncited.size,skin+' uncited count');
  if(sc.counts_verified_against_fresh_skin!==false)
    assert.strictEqual(cited.length+uncited.size,Object.keys(reasons).length,skin+' partition');
  for(const id of cited){
    if(sc.counts_verified_against_fresh_skin!==false)assert(reasons[id],skin+' cited id exists '+id);
    assert(!uncited.has(id),skin+' disjoint '+id);
    const c=sc.citations[id];
    assert(c.citation&&c.record,skin+' citation+record '+id);
    const src=String(reasons[id].source||'').toLowerCase();
    assert(!src.includes('design-hypothesis')&&!src.startsWith('unverified')
      &&reasons[id].basis!=='design hypothesis',skin+' never cite hyp/unverified '+id);
  }
  if(sc.counts_verified_against_fresh_skin!==false)
    for(const id of uncited)assert(reasons[id],skin+' uncited id exists '+id);
  tot.reasons+=sc.counts.reasons;tot.cited+=sc.counts.cited;tot.uncited+=sc.counts.uncited;
}
assert(tot.cited>5000,'substantial coverage '+JSON.stringify(tot));
console.log('mcp-citations PASS',JSON.stringify(tot));
