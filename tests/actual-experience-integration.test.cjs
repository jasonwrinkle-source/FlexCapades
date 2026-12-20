const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const api=require('../app/js/actual-experience/layer.js'),anchors=require('../app/js/actual-experience/anchors.js');
class El {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};}
  append(el){this.children.push(el)}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this.attrs[k]=v}
}
const els={markMenu:new El('menu'),markCanonicalWrap:new El('wrap'),markLinearIntensityBox:new El('box')};
els.markCanonicalWrap.parentNode={insertBefore(el){els[el.id]=el}};
const profiles={p:{xoi0006:{advocacy:{line:100},receptivity:{line:20}}},q:{}};
let active='p',topic='xoi0006',dirty=0,compare=false,sync=0;
const ctx=vm.createContext({window:{SX:{SX_ACTIVE_SKIN:'oikoscapades'},SXActualExperience:api,SXActualAnchors:anchors},document:{getElementById:id=>els[id],createElement:t=>new El(t)},profileSkins:{p:'oikoscapades',q:'oikoscapades'},vt:profiles,Et:'empty',sampleProfileFlags:{},ft:{},Ke:new Set(['xoi0006','xoi0011']),sxActualRatings:{},sxActiveProfileId:()=>active,Qr:topic,sxComparisonActive:()=>compare,sxTouchProfile:()=>dirty++,sxSyncMarkRatings:()=>sync++,sxDecodeTopicStance:()=>({advocacy:{line:100}})});
vm.runInContext(fs.readFileSync('app/js/modules/02j1-actual-experience.js','utf8'),ctx);
assert.equal(ctx.sxActualPlacard(topic,[]),false);
let area=els.sxActualLayer;assert.equal(area.children.length,1);
area.children[0].children[1].onclick();
const wrap=new El('wrap');assert.equal(ctx.sxActualPlacard(topic,[wrap]),true);assert.equal(wrap.hidden,true);
let row=area.children[2];assert.equal(row.children[2].textContent,'Unrated / not applicable');
row.children[1].children[0].onclick();
assert.equal(ctx.sxActualRatings.p.xoi0006.position.line,-100);
assert.equal(profiles.p.xoi0006.advocacy.line,100);assert.equal(profiles.p.xoi0006.receptivity.line,20);assert.equal(dirty,1);
const local=ctx.sxActualAttach({},'p',{mode:'local-backup'});assert.equal(local.actualRatings.xoi0006.position.line,-100);
ctx.sxActualRestore('q',local,false);assert.equal(ctx.sxActualRatings.q.xoi0006.position.line,-100);
ctx.sxActualRestore('q',{actualRatings:{}},true);assert.equal(ctx.sxActualRatings.q.xoi0006.position.line,-100);
let scope={mode:'ordinary-profile',allowedIds:new Set(['xoi0006']),passesVeil:()=>true};
assert.equal(ctx.sxActualAttach({},'p',scope).actualRatings.xoi0006.position.line,-100);
for(const o of [{...scope,includeActual:false},{...scope,passesVeil:()=>false},{...scope,allowedIds:new Set()},{mode:'survey'},{mode:'qr'},{mode:'qr',includeActual:false,allowedIds:new Set(['xoi0006']),passesVeil:()=>true},{mode:'reveal'},{mode:'telemetry'},{mode:'receipt'}])assert.equal(ctx.sxActualAttach({},'p',o).actualRatings,undefined);
// QR validated 2026-12-13 under the explicit D028 control: included +
// Veil-scoped emits; excluded, Veil-fail, or empty scope emits nothing.
const qrScope={mode:'qr',includeActual:true,allowedIds:new Set(['xoi0006']),passesVeil:()=>true};
assert.equal(ctx.sxActualAttach({},'p',qrScope).actualRatings.xoi0006.position.line,-100);
for(const o of [{...qrScope,passesVeil:()=>false},{...qrScope,allowedIds:new Set()}])assert.equal(ctx.sxActualAttach({},'p',o).actualRatings,undefined);
const stale=row.children[1].children[1];active='q';stale.onclick();assert.equal(ctx.sxActualRatings.q.xoi0006.position.line,-100);
active='p';compare=true;assert.equal(ctx.sxActualPlacard(topic,[]),false);assert.equal(area.hidden,true);compare=false;
ctx.sxActualPlacard(topic,[]);area.children[2].children[3].onclick();assert.equal(ctx.sxActualRatings.p.xoi0006,undefined);
assert.equal(api.normalizeMap({xoi0006:{anchorVersion:'actual-v1',position:{line:0}}},anchors.catalog).xoi0006,undefined);
assert.equal(api.compare({anchorVersion:'actual-v1',position:{line:-100}},{anchorVersion:'actual-v1',position:{line:100}},anchors.catalog.xoi0006,true),null);
assert.equal(Object.values(anchors.catalog).every(x=>!x.comparable),true);
// Foundation gate (Jason proceed, 2026-12-16): every pilot anchor names a
// canonical topic in its skin, stays actual-only (never comparable), and
// carries its own prompt — anchors never borrow desired-rating wording.
for(const [id,spec] of Object.entries(anchors.catalog)){
  const skin=JSON.parse(fs.readFileSync(`app/data/skins/${spec.skin}.json`,'utf8'));
  const ids=new Set(skin.categories.flatMap(c=>c.topics.map(t=>t.id)));
  assert.equal(ids.has(id),true,`${id} must exist in ${spec.skin}`);
  assert.equal(spec.comparable,false,`${id} stays actual-only`);
  assert.equal(typeof spec.prompt,'string');assert.ok(spec.prompt.length>0);
}
assert.equal(Object.keys(anchors.forSkin('oikoscapades')).length,6);
console.log('PASS actual placard switch, independent edit, clear, stale profile guard, local restore, Veil, scope and transport guards');
