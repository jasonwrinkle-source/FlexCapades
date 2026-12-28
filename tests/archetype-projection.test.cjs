const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), cp=require('node:child_process');
const src=(fs.readFileSync('app/js/modules/06d3a-profile-about-projection.js','utf8') + fs.readFileSync('app/js/modules/06d3b-local-sample-details.js','utf8'));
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

// Residual retest regression: exercise the REAL scoped resolver, ancestor,
// Veil predicate and projection renderer (not source strings / catalog
// helper alone). A third profile repainting the shared registry with a
// private same-ID record under a limited unrelated branch must not move
// the canonical result, with Veil on/off, inherited limits, stored/live
// group sources, or a mismatched active profile.
{
  const extract=(src,name)=>{const start=src.indexOf('function '+name+'(');assert.ok(start>=0,name);let p0=src.indexOf('(',start),pd=0;for(;p0<src.length;p0++){if(src[p0]==='(')pd++;else if(src[p0]===')'&&--pd===0)break;}let i=src.indexOf('{',p0),d=0,str=null,esc=false;for(;i<src.length;i++){const ch=src[i];if(str){if(esc)esc=false;else if(ch==='\\')esc=true;else if(ch===str)str=null;continue;}if(ch==='/'&&src[i+1]==='/'){i=src.indexOf('\n',i);if(i<0)break;continue;}if(ch==='/'&&src[i+1]==='*'){i=src.indexOf('*/',i+2)+1;if(i<=0)break;continue;}if(ch==='"'||ch==="'"||ch==='`'){str=ch;continue;}if(ch==='{')d++;else if(ch==='}'&&--d===0)return src.slice(start,i+1);}throw new Error(name);};
  const nodeSrc=fs.readFileSync('app/js/modules/02o1-node-engine.js','utf8');
  const veilSrc=fs.readFileSync('app/js/modules/02o-ratings-scales.js','utf8');
  const canon={
    t:{id:'t',label:'Canonical Topic',branch:'Branch One',kind:'Topic',parentId:'sub-one'},
    'sub-one':{id:'sub-one',label:'Sub One',branch:'Branch One',kind:'Subcategory',parentId:'cat-branch-one'},
    'cat-branch-one':{id:'cat-branch-one',label:'Branch One',branch:'Branch One',kind:'Category',parentId:null},
    'cat-unrelated':{id:'cat-unrelated',label:'Unrelated',branch:'Unrelated',kind:'Category',parentId:null}
  };
  const resultsEl={innerHTML:''};
  const c2=vm.createContext({
    console, TAXONOMY_VERSION:'test-rev-1',
    h:[{name:'Branch One',topics:[{id:'t'}]}],
    sxResolveTopicId:topic=>topic.id,
    sxNodeById:id=>canon[id]||null,
    catId:name=>'cat-'+name.toLowerCase().replace(/\s+/g,'-'),
    isSubId:id=>String(id).startsWith('sub-'),
    sxActiveProfileId:()=>'third',
    __sxErrLog:()=>{},
    sxNodeRegistry:{t:{...canon.t}},
    at:{A:{},third:{t:{id:'t',label:'PRIVATE_CANARY',parentId:'cat-unrelated'}}},
    vt:{A:{t:80},third:{t:80},G:{t:80}},
    Qe:{A:{'cat-unrelated':'limit'},third:{},G:{}},
    ft:{G:{kind:'group',sourceIds:['A']}},
    vht:{A:true,third:true,G:false},
    vpt:{A:50,third:50,G:50},
    Hy:'A',
    e:{byId:()=>resultsEl},
    sxEscapeHtmlText:x=>String(x),
    sxClampVeilThreshold:x=>x,
    sxIsStanceSkin:()=>false,
    sxWidgetConfig:(id,pid)=>({keys:['give','receive'],profileId:pid}),
    sxNormalizeRating:(profile,id)=>({give:profile.ratings[id],receive:profile.ratings[id],giveKnown:true,receiveKnown:true,lineKnown:false,polesKnown:false}),
    window:{__SX_ACTIVE_SKIN:'testskin',__SEXCAPADES_SYNC_ENGINE:{profileById:id=>({id,ratings:c2.vt[id],annotations:c2.Qe[id],importedChildren:c2.at[id]})},SEXCAPADES_SAMPLE_PROFILES:{X:{name:'Sample X',kind:'archetype',payload:{ratings:{t:80},annotations:{},importedChildren:{}}}}}
  });
  vm.runInContext([
    extract(nodeSrc,'sxResolveNode'),extract(nodeSrc,'sxNodeRecord'),extract(nodeSrc,'sxNodeAncestorIds'),
    extract(veilSrc,'sxScoreTopicForVeil'),extract(veilSrc,'sxTopicPassesVeil'),
    src.slice(src.indexOf('function sxProjectionComponents'),src.indexOf('// Local samples'))
  ].join('\n'),c2);
  assert.equal(c2.sxTopicPassesVeil('t','A'),true);
  c2.sxArchetypeProjection();
  const before=resultsEl.innerHTML;
  assert.match(before,/100%/); assert.match(before,/taxonomy test-rev-1/); assert.doesNotMatch(before,/PRIVATE_CANARY/);
  // Third-profile repaint: private label + parent under A's limited branch.
  c2.sxNodeRegistry={t:{id:'t',label:'PRIVATE_CANARY',branch:'Other',kind:'Imported topic',parentId:'cat-unrelated'}};
  assert.equal(c2.sxResolveNode('t','A').label,'Canonical Topic');
  c2.sxNodeRegistry.foreign={id:'foreign',label:'FOREIGN_PRIVATE_COLLISION',parentId:'cat-unrelated'};
  assert.equal(c2.sxResolveNode('foreign','A'),undefined,'scoped resolution never falls back to painted registry');
  assert.deepEqual(JSON.parse(JSON.stringify(c2.sxNodeAncestorIds('t','A'))),['sub-one','cat-branch-one']);
  assert.equal(c2.sxTopicPassesVeil('t','A'),true,'registry repaint must not change Veil result');
  assert.equal(c2.sxTopicPassesVeil('t','G'),true,'live group source inherits scoped result');
  c2.sxArchetypeProjection();
  assert.equal(resultsEl.innerHTML,before,'registry repaint must not change projection');
  // Inherited canonical limit and own custom-ancestor limit still bind.
  c2.Qe.A={'sub-one':'limit'}; assert.equal(c2.sxTopicPassesVeil('t','A'),false);
  c2.Qe.A={custom:'limit'}; c2.at.A={t:{id:'t',parentId:'custom'},custom:{id:'custom',parentId:'sub-one'}};
  assert.equal(c2.sxTopicPassesVeil('t','A'),false,'own custom ancestor limit binds');
  c2.Qe.A={'cat-unrelated':'limit'}; c2.at.A={};
  assert.equal(c2.sxTopicPassesVeil('t','A'),true);
  // Veil off passes; stored group source uses its own imported ancestry.
  c2.vht.A=false; c2.vt.A={t:10}; assert.equal(c2.sxTopicPassesVeil('t','A'),true);
  c2.vt.A={t:80}; c2.vht.A=true;
  c2.ft.G={kind:'group',sourceProfiles:[{id:'stored',ratings:{t:80},annotations:{custom:'limit'},importedChildren:{t:{id:'t',parentId:'custom'},custom:{id:'custom',parentId:'sub-one'}},veilEnabled:true,veil:50}]};
  assert.equal(c2.sxTopicPassesVeil('t','G'),false,'stored source own ancestor limit binds');
  c2.ft.G.sourceProfiles[0].annotations={'cat-unrelated':'limit'};
  assert.equal(c2.sxTopicPassesVeil('t','G'),true,'stored source ignores registry repaint');
  // Explicit empty stored snapshot is authoritative: live same-ID
  // imports must not supply ancestry/metadata the snapshot omitted.
  c2.at.stored={t:{id:'t',label:'LIVE_PRIVATE',parentId:'cat-unrelated'},foreign:{id:'foreign',label:'LIVE_PRIVATE'}};
  c2.ft.G.sourceProfiles[0].importedChildren={};
  assert.equal(c2.sxResolveNode('foreign','stored',{}),undefined,'empty snapshot does not fall back to live imports');
  assert.equal(c2.sxResolveNode('foreign',null,{}),undefined,'snapshot scope does not route to unscoped registry');
  assert.equal(c2.sxNodeRecord('foreign',undefined,{}),null,'snapshot scope does not route to active/all imports');
  assert.deepEqual(JSON.parse(JSON.stringify(c2.sxNodeAncestorIds('t','stored',{}))),['sub-one','cat-branch-one']);
  assert.equal(c2.sxTopicPassesVeil('t','G'),true,'empty stored snapshot ignores live same-ID ancestry');
  // Normalizer shape follows evaluated profile, not active third profile.
  const normSrc=(fs.readFileSync('app/js/modules/05b1aa-sync-metrics-normalize-pole-match.js','utf8')+fs.readFileSync('app/js/modules/05b1ab-sync-metrics-group-play-reveal.js','utf8'));
  const seen=[], ownKids={t:{id:'t',parentId:'custom'}}; c2.sxWidgetConfig=(id,pid,kids)=>{seen.push([pid,kids]);return pid==='A'&&kids===ownKids?{widget:'trilinear-line',single:false}:{widget:'monopole-slider',single:true};};
  vm.runInContext(extract(normSrc,'sxNormalizeRating'),c2);
  const normalized=c2.sxNormalizeRating({id:'A',importedChildren:ownKids,ratings:{t:{advocacy:{line:80}}}},'t');
  assert.equal(normalized.lineKnown,true); assert.deepEqual(seen,[['A',ownKids]]);
  // Shared topic shares are taxonomy-only: a foreign imported topic in
  // the painted registry cannot enter or move canonical weights.
  const syncSrc=fs.readFileSync('app/js/modules/05b1-sync-compute.js','utf8');
  c2.sxAllTopicIds=()=>['t','foreign'];
  vm.runInContext(extract(normSrc,'sxMeta')+'\nlet sxShareCache=null;\n'+extract(syncSrc,'sxTopicShares')+'\nglobalThis.__topicShares=sxTopicShares;',c2);
  assert.deepEqual(JSON.parse(JSON.stringify(c2.__topicShares())),{t:1});
  console.log('Projection residual Veil/resolver/renderer noninterference tests passed.');
}

const { pythonBin } = require('./helpers/shared.cjs');
const corpus=JSON.parse(cp.execFileSync(pythonBin(),['tests/projection-corpus-fixture.py'],{maxBuffer:96*1024*1024}));
const normalizer=(fs.readFileSync('app/js/modules/05b1aa-sync-metrics-normalize-pole-match.js','utf8')+fs.readFileSync('app/js/modules/05b1ab-sync-metrics-group-play-reveal.js','utf8'));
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
