const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), cp=require('node:child_process');
const src=fs.readFileSync('app/js/modules/06d3-profile-about.js','utf8');
const ctx=vm.createContext({});
vm.runInContext(src.slice(src.indexOf('function sxProjectionComponents'),src.indexOf('// Profile-to-archetype projection')),ctx);
const {sxProjectionKernel:k,sxProjectionDispersion:d,sxProjectionComponents:c,sxProjectionReceipts:r,sxProjectionCanonicalCatalog,sxProjectionAnnotationScope,sxProjectionFantasyScope,sxProjectionDisplayQualifier}=ctx;
const rec=(components,flags={})=>({components,...flags});
const user={a:rec({line:80}),b:rec({line:80})}, opp={a:rec({line:-80}),b:rec({line:-80})};
const ids=['a','b'], share={a:.5,b:.5}, variance=d([user,opp],ids);
assert.equal(k(user,user,ids,share,variance).score,100);
assert.equal(k(user,opp,ids,share,variance).score,-100);
assert.equal(k(user,user,ids,share,{}).fallback,true);
assert.equal(k({a:rec({line:0})},{a:rec({line:0})},ids,share,{}),null);
assert.equal(k(user,{a:rec({line:0})},ids,share,{}),null);
assert.equal(k(user,{a:rec({give:80})},ids,share,{}),null);
assert.equal(k(user,{a:rec({line:80})},ids,share,variance).score,50);
assert.equal(k(user,{a:rec({line:80}),b:rec({line:80},{blocked:true})},ids,share,variance).score,100);
assert.equal(k({a:rec({line:80},{fantasy:true})},user,ids,share,variance),null);
assert.deepEqual(JSON.parse(JSON.stringify(c({advocacyKnown:true,receptivityKnown:true,polesKnown:true,poles:{left:40},receptivity:{poles:{right:99}}}))),{'pole:left':40});
assert.equal(r(k(user,opp,ids,share,variance).rows,{},x=>x).divergences.length,2);
console.log('Projection signed, sparse, fallback, missing-component, limit, fantasy and receipt tests passed.');
// Display/privacy HOLD regressions: negative-excess drivers, sparse/tie
// qualifiers, canonical-only catalog/shares/labels, profile-scoped
// ancestry, and third-profile registry repaint noninterference.
assert.deepEqual(JSON.parse(JSON.stringify(r([{id:'a',dot:.2,divergence:0,variance:1}],{a:.8},x=>x).drivers)),[]);
assert.deepEqual(JSON.parse(JSON.stringify(r([{id:'a',dot:.2,divergence:0,variance:1}],{a:.1},x=>x).drivers)),['a']);
assert.match(sxProjectionDisplayQualifier({shared:1,score:-12,ramp:.125,fallback:true},2),/insufficient evidence.*13%.*tied at -12%.*share-weight fallback/);
const canonicalNodes={
  t:{id:'t',label:'Canonical Topic',branch:'Branch One',kind:'Topic',parentId:'sub-one'},
  u:{id:'u',label:'Second Topic',branch:'Branch One',kind:'Topic',parentId:'sub-one'},
  'sub-one':{id:'sub-one',label:'Sub One',branch:'Branch One',kind:'Subcategory',parentId:'cat-branch-one'},
  'cat-branch-one':{id:'cat-branch-one',label:'Branch One',branch:'Branch One',kind:'Category',parentId:null}
};
ctx.h=[{name:'Branch One',topics:[{id:'t'},{id:'u'}]}];
ctx.sxResolveTopicId=topic=>topic.id;
ctx.sxNodeById=id=>canonicalNodes[id]||null;
ctx.catId=name=>'cat-'+name.toLowerCase().replace(/\s+/g,'-');
ctx.sxNodeRegistry={t:{id:'t',label:'PRIVATE_COLLIDING_LABEL',branch:'Private Branch',kind:'Imported topic',parentId:'private-parent'},private:{id:'private',label:'Private Topic',branch:'Private Branch',kind:'Imported topic',parentId:'private-parent'}};
const catalogBefore=sxProjectionCanonicalCatalog();
assert.deepEqual(JSON.parse(JSON.stringify(catalogBefore.ids)),['t','u']);
assert.equal(catalogBefore.metas.t.label,'Canonical Topic');
assert.deepEqual(JSON.parse(JSON.stringify(catalogBefore.shares)),{t:.5,u:.5});
// Third profile repaints registry: same-ID substitution, a new private
// branch/topic, and changed parentage must not move anything canonical.
ctx.sxNodeRegistry={t:{id:'t',label:'THIRD_PROFILE_LABEL',branch:'Third Branch',kind:'Imported topic',parentId:'third-parent'},third:{id:'third',label:'Third Private',branch:'Third Branch',kind:'Imported topic',parentId:'third-parent'}};
const catalogAfter=sxProjectionCanonicalCatalog();
assert.deepEqual(JSON.parse(JSON.stringify(catalogAfter)),JSON.parse(JSON.stringify(catalogBefore)));
assert.equal(sxProjectionAnnotationScope({annotations:{'sub-one':'limit',t:'favorite'}},'t',catalogBefore.metas.t,'limit'),true);
assert.equal(sxProjectionAnnotationScope({annotations:{'sub-one':'limit',t:'favorite'}},'t',catalogBefore.metas.t,'favorite'),false);
assert.equal(sxProjectionFantasyScope({fantasyOnly:{'cat-branch-one':true}},'t',catalogBefore.metas.t),true);
const ownCustom={annotations:{custom:'limit'},importedChildren:{t:{id:'t',parentId:'custom'},custom:{id:'custom',parentId:'sub-one'}}};
assert.equal(sxProjectionAnnotationScope(ownCustom,'t',catalogBefore.metas.t,'limit'),true);
assert.equal(sxProjectionAnnotationScope({annotations:{custom:'limit'}},'t',catalogBefore.metas.t,'limit'),false);
const renderer=src.slice(src.indexOf('function sxArchetypeProjection'),src.indexOf('// Local samples'));
assert.ok(!renderer.includes('sxAllTopicIds()')&&!renderer.includes('sxTopicShares()')&&!renderer.includes('sxMeta('),'projection renderer must not read imported-topic registry metadata/shares');
assert.match(renderer,/Distinctive relative to pool/);
assert.match(renderer,/No pool-relative distinctive drivers/);
assert.match(renderer,/closest result is tied/);
console.log('Projection display/privacy, canonical catalog, ancestry and registry-repaint tests passed.');

const corpus=JSON.parse(cp.execFileSync('python3',['tests/projection-corpus-fixture.py'],{maxBuffer:96*1024*1024}));
const normalizer=fs.readFileSync('app/js/modules/05b1a-sync-metrics.js','utf8');
const line=fs.readFileSync('app/js/modules/02o2-stance-scales.js','utf8');
vm.runInContext(normalizer.slice(normalizer.indexOf('function sxNormalizeRating'),normalizer.indexOf('function sxAnnotationFor')),ctx);
vm.runInContext(line.slice(line.indexOf('function sxDeriveTrilinearLine'),line.indexOf('function sxDecodeTopicStance')),ctx);
let pairs=0,self=0,normalized=0;
for(const skin of corpus){
 const raw=JSON.parse(fs.readFileSync('app/data/skins/'+skin.skin+'.json','utf8'));
 const topics={};for(const cat of raw.categories){for(const t of cat.topics||[])topics[t.id]=t;for(const sub of cat.subcategories||[])for(const t of sub.topics||[])topics[t.id]=t;}
 ctx.sxWidgetConfig=id=>{const t=topics[id]||{},poleKeys=(t.poles||[]).map(x=>x.key),widget=t.widget||(poleKeys.length===1?'monopole-slider':poleKeys.length?'xy-switchbox':null);return {widget,poleKeys,single:widget==='monopole-slider'};};
 for(const key of skin.keys)for(const id of skin.ids){
  const actual=c(ctx.sxNormalizeRating(raw.samples[key].payload,id));
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),skin.profiles[key][id].components,skin.skin+' normalization '+key+' '+id);normalized++;
 }
 const v=d(skin.keys.map(key=>skin.profiles[key]),skin.ids);
 for(const u of skin.keys){
 const scored=skin.keys.map(a=>[a,k(skin.profiles[u],skin.profiles[a],skin.ids,skin.shares,v)]).filter(x=>x[1]);
 const means={},counts={};
 for(const [,x] of scored)for(const row of x.rows){means[row.id]=(means[row.id]||0)+row.dot;counts[row.id]=(counts[row.id]||0)+1;}
 for(const id of Object.keys(means))means[id]/=counts[id];
 for(const expected of skin.receipts[u]){
 const x=scored.find(([key])=>key===expected.key)[1], got=r(x.rows,means,id=>skin.labels[id]);
 // Same receipt strengths; avoid locale-specific ordering for exact ties.
 assert.equal(got.drivers.length,expected.distinctive.length);
 assert.equal(got.divergences.length,expected.diverges.length);
 }
 }
 for(const u of skin.keys)for(const a of skin.keys){
  const x=k(skin.profiles[u],skin.profiles[a],skin.ids,skin.shares,v), expected=skin.expected[u][a];
  assert.deepEqual(x?[x.score,x.shared]:null,expected,skin.skin+' '+u+' '+a);
  if(u===a&&x){assert.equal(x.score,100);self++;}
  if(x)assert.ok(x.raw>=-100&&x.raw<=100);
  pairs++;
 }
}
console.log('Corrected reference corpus: '+corpus.length+' skins, '+pairs+' ordered pairs, '+self+' nondegenerate exact self projections; '+normalized+' normalized topic records.');
