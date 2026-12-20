// Run at the repository root on e264048. Read-only, synthetic profile data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const mod=f=>read('app/js/modules/'+f+'.js');
const rows=read('docs/collaboration/RESEARCH/2026-12-19-chatterine-batch4-validation.md');
const ids=Array.from(rows.matchAll(/^\| (x\w+) /gm),m=>m[1]);
const topics={},reasons=new Set(),counts={};
const ctx={clamp:(x,lo,hi)=>Math.min(hi,Math.max(lo,x)),window:{},PROFILE_STORAGE_VERSION:17};
function run(src,start,end){
 const a=src.indexOf(start), b=src.indexOf(end,a+1);
 assert(a>=0 && b>a,start);
 vm.runInNewContext(src.slice(a,b),ctx);
}
const widget=read('site-tree/public_html/widgets/placard-widget.js');
vm.runInNewContext(widget,ctx);
const W=ctx.window.SXPlacardWidget;
run(widget,'function poleAt(lean)','function makeSlider(');
run(widget,'function seedFlank(','shapeState = {');
run(mod('02o2-stance-scales'),'function sxDeriveTrilinearLine(','function sxDecodeTopicStance(');
run(mod('09-profile-storage'),'function migrateStoredProfilePayload(','function readStoredProfilePayload(');
const ingest=mod('06c1-profile-ingest');
run(ingest,'var WIDGET_FIT_TRI =','function sxMigrateMatterPoleRenames(');
run(ingest,'function sxMigrateGeometrySplitsMerges(','function sxMigratePolisUnified(');
for(const skin of ['theori','experi','matter','quanta']){
 const d=JSON.parse(read('app/data/skins/'+skin+'capades.json'));
 for(const c of d.categories)for(const g of [c,...(c.subcategories||[])])
 for(const t of [...(g.topics||[]),...(g.parentTopics||[])]){
  assert(!topics[t.id]);topics[t.id]=t;
  if(!ids.includes(t.id))continue;
  const shape=W.shapeOf(t);assert.notEqual(shape,'notice');
  counts[shape]=(counts[shape]||0)+1;
  assert.deepEqual(t.poles.map(p=>p.key).sort(),Object.keys(t.research).sort());
  for(const pole of Object.values(t.research))for(const r of pole.reasonList){
   assert(!reasons.has(r.id)&&r.text.trim());reasons.add(r.id);
  }
 }
}
assert.deepEqual([Object.keys(topics).length,ids.length,reasons.size],[289,66,651]);
console.log(counts);
for(const id of ['xth0034','xex0025']){
 const t=topics[id];ctx.poles=t.poles;
 const keys=t.poles.map(p=>p.key);
 const values=Object.fromEntries(keys.map((k,n)=>[k,n===2?100:-100]));
 const derive=keys=>ctx.sxDeriveTrilinearLine(id,values,{widget:t.widget,poleKeys:keys});
 const swapped=[keys[0],keys[2],keys[1]];
 const result=[ctx.poleAt(0),derive(keys),derive(swapped)];
 console.log(id,result);
 assert.deepEqual(result,[t.poles[1].label,id==='xex0025'?0:100,id==='xex0025'?100:0]);
 assert.equal(ctx.sxDeriveTrilinearLine(id,{line:22},{widget:t.widget,poleKeys:swapped}),22);
}
function roundTrip(id,vals,intensity){
 const t=topics[id],poles=t.poles;
 Object.assign(ctx,{poles,shape:W.shapeOf(t),isRadar:t.widget==='diamond'||t.widget.endsWith('-radar')});
 const seed=Object.fromEntries(poles.map((p,i)=>[p.key,vals[i]]));
 const state=ctx.seedFlank(seed,intensity,100);
 const out=W.shapeFlankAssignments(ctx.shape,poles,'advocacy',state);
 return Array.from(out.slice(0,poles.length),s=>Number(s.split('=')[1]));
}
assert.deepEqual(roundTrip('xma0022',[80,-40,0,100,70],80),[64,32,0,80,56]);
assert.deepEqual(roundTrip('xma0013',[100,0,100,0,0],100),[100,0,100,0,0]);
assert.deepEqual(roundTrip('xex0034',[100,100,100],90),[30,30,30]);
assert.deepEqual(roundTrip('xex0059',[50,0,50,0],100),[25,25,25,25]);
assert.deepEqual(roundTrip('xma0068',[90,-60],80),[90,-60]);
const p={skin:'expericapades',ratings:{xex0032:{advocacy:{line:-30},receptivity:{line:60}}}};
ctx.sxMigrateWidgetFitShapes(p,new Set(['xex0032']));
assert.deepEqual(Object.values(p.ratings.xex0032.advocacy),[30,70,0]);
assert.deepEqual(Object.values(p.ratings.xex0032.receptivity),[0,40,60]);
const profile=()=>({skin:'quantacapades',ratings:{xqa0065:81,xqa0027:0}});
const q=profile(),dropped=[];
ctx.sxMigrateGeometrySplitsMerges(q,new Set(Object.keys(q.ratings)),[],dropped);
assert.equal(q.ratings.xqa0027,0);assert(!('xqa0065' in q.ratings));assert(dropped.some(x=>x.value===81));
const migrated=ctx.migrateStoredProfilePayload({v:9,profiles:{a:profile()}}).profiles.a;
assert.equal(migrated.ratings.xqa0027,0);assert(!('xqa0065' in migrated.ratings));
assert(migrated.droppedKeys.some(x=>x.value===81));
const fresh=profile();fresh.taxonomyVersion='2026-12-19.1';
ctx.sxMigrateGeometrySplitsMerges(fresh,new Set(Object.keys(fresh.ratings)),[],[]);
assert.equal(fresh.ratings.xqa0065,81);
const all={ratings:Object.fromEntries(ids.map(i=>[i,0]))};
assert.equal(Object.keys(ctx.migrateStoredProfilePayload({v:16,profiles:{a:all}}).profiles.a.ratings).length,66);
assert.equal(ctx.migrateStoredProfilePayload({v:16,profiles:{a:all}}).v,17);
const old={skin:'mattercapades',ratings:{xma0011:{advocacy:{hype:23,reality:-64}},xma0013:{advocacy:{'pursue-both':42}}}};
const m=ctx.migrateStoredProfilePayload({v:1,profiles:{a:old}}).profiles.a;
console.log('Legacy Matter',m.ratings.xma0011,m.ratings.xma0013);
assert.equal(m.ratings.xma0011.advocacy['breakthrough-near'],23);
assert.equal(m.ratings.xma0011.advocacy.oversold,-64);
assert.equal(m.ratings.xma0013.advocacy['multi-concept-portfolio'],42);
let mixed=0,answers=0;
for (const skin of ['theori','experi','matter','quanta']){
 const d=JSON.parse(read('app/data/skins/'+skin+'capades.json'));
 for(const s of Object.values(d.samples))for(const [id,value] of Object.entries(s.payload.ratings)){
  if(!ids.includes(id))continue;
  answers++;
  if(!['diamond','star-radar','hexad-radar'].includes(topics[id].widget))continue;
  for(const side of ['advocacy','receptivity']){
   const vals=topics[id].poles.map(p=>value?.[side]?.[p.key]??0);
   if(Math.min(...vals)<0&&Math.max(...vals)>0)mixed++;
  }
 }
}
assert.equal(mixed,264);assert.equal(answers,1050);
console.log('Batch 4 baseline checks passed', {answers,mixed});
