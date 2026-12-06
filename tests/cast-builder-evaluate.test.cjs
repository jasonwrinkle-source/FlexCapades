const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const ctx=vm.createContext({window:{},console});
vm.runInContext(fs.readFileSync('app/js/modules/10g-cast-builder-evaluate.js','utf8'),ctx);
const ev=ctx.window.__sxCastBuilder.evaluate;
const rec=(o)=>Object.assign({label:o.id,ratings:{a:{give:80,receive:80,giveKnown:true,receiveKnown:true},b:{give:80,receive:80,giveKnown:true,receiveKnown:true}},agreement:.9,careA:80,careB:80,straightAdvocacy:80},o);
const pair=(topics,scores)=>({topicsById:Object.fromEntries(topics.map(t=>[t.id,t])),
  straight:{byId:Object.fromEntries(topics.map(t=>[t.id,Object.assign({status:'shared'},t.straight||{})]))},
  canonicalScores:scores||{cross:42}});
const shared=rec({id:'shared',label:'Shared value'});
const opposed=rec({id:'opposed',label:'Opposed',agreement:.1,lineA:-80,lineB:80,
  receptivityA:{line:70,intensity:70},receptivityB:{line:-70,intensity:70},
  straight:{lineA:-80,lineB:80}});
const subject={id:'S',uuid:'u-s',name:'Subject'};
// Counterpoint: shared ground + receptive difference qualifies.
let out=ev({role:'internal-counterpoint',subject,candidates:[
 {id:'C',uuid:'u-c',name:'Counter',sourceClass:'sample/archetype',pair:pair([shared,opposed])},
 {id:'Z',uuid:'u-z',name:'ZeroRec',pair:pair([shared,Object.assign({},opposed,{receptivityB:{line:-70,intensity:0}})])},
],veilAllowedById:{S:['shared','opposed'],C:['shared','opposed'],Z:['shared','opposed']}});
assert.equal(out.recommendations[0].id,'C'); assert.equal(out.recommendations[0].qualified,true);
assert.equal(out.recommendations.find(r=>r.id==='Z').qualified,false,'zero receptivity never qualifies');
assert.equal(out.recommendations[0].canonicalScores,null,'unscoped canonical aggregate never passed through');
// Scope leakage: hidden topic changes cannot alter output.
const hidden=rec({id:'hidden',label:'Hidden'});
const mk=(h)=>ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([shared,h])}],
  veilAllowedById:{S:['shared'],C:['shared','hidden']}});
assert.equal(JSON.stringify(mk(hidden).recommendations),JSON.stringify(mk(Object.assign({},hidden,{agreement:0,careA:0})).recommendations));
assert.ok(!JSON.stringify(mk(hidden)).includes('Hidden'));
// Explicit topics bound scope; unknown disclosed; coverage tuple.
out=ev({role:'story-embodiment',subject,explicitTopicIds:['shared','missing'],candidates:[
 {id:'C',uuid:'u-c',name:'C',pair:pair([shared,opposed])}],veilAllowedById:{S:['shared','missing'],C:['shared','missing']}});
assert.equal(JSON.stringify(out.recommendations[0].coverage),JSON.stringify({covered:1,total:2,uncoveredTopicIds:['missing']}));
assert.equal(JSON.stringify(out.recommendations[0].unknownTopicIds),JSON.stringify(['missing']));
// Sparse/unknown: insufficient, still selectable, no negative score fields.
out=ev({role:'fireside-companion',subject,candidates:[{id:'E',uuid:'u-e',name:'Empty',pair:pair([])}],veilAllowedById:{S:[],E:[]}});
assert.equal(out.recommendations[0].insufficientEvidence,true);
assert.equal(out.recommendations[0].selectable,true);
assert.ok(!('score' in out.recommendations[0]));
// Same-name distinct by uuid; duplicate uuid deduped; subject excluded.
out=ev({role:'indaba-enriching',subject,candidates:[
 {id:'A',uuid:'u-1',name:'Same',pair:pair([shared])},
 {id:'B',uuid:'u-2',name:'Same',pair:pair([shared])},
 {id:'A2',uuid:'u-1',name:'Same',pair:pair([shared])},
 {id:'S2',uuid:'u-s',name:'Subject',pair:pair([shared])}],veilAllowedById:{S:['shared'],A:['shared'],B:['shared'],A2:['shared'],S2:['shared']}});
assert.equal(out.recommendations.length,2); assert.equal(out.duplicatesDropped,1);
// Canonical scores invariance: input pair not mutated.
const p=pair([shared],{cross:7,straight:9}); const before=JSON.stringify(p);
ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:p}],veilAllowedById:{S:['shared'],C:['shared']}});
assert.equal(JSON.stringify(p),before);
// Deterministic ordering regardless of candidate order.
const cands=[{id:'B',uuid:'u-b',name:'Beta',pair:pair([shared])},{id:'A',uuid:'u-a',name:'Alpha',pair:pair([shared])}];
assert.equal(JSON.stringify(ev({role:'indaba-enriching',subject,candidates:cands,veilAllowedById:{S:['shared'],A:['shared'],B:['shared']}}).recommendations.map(r=>r.id)),
                 JSON.stringify(ev({role:'indaba-enriching',subject,candidates:[...cands].reverse(),veilAllowedById:{S:['shared'],A:['shared'],B:['shared']}}).recommendations.map(r=>r.id)));

// HOLD 1: missing Veil scope fails closed (no implicit all).
out=ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([shared])}]});
assert.equal(out.recommendations[0].qualified,false); assert.equal(out.recommendations[0].scopeAvailable,false);
assert.equal(out.recommendations[0].evidence.length,0);
out=ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([shared])}],veilAllowedById:{S:['shared']}});
assert.equal(out.recommendations[0].qualified,false,'missing candidate scope fails closed');
// HOLD 2/3: duplicate explicit IDs deduped; hidden explicit IDs not disclosed/counted.
out=ev({role:'story-embodiment',subject,explicitTopicIds:['shared','shared','hidden','hidden'],candidates:[
 {id:'C',uuid:'u-c',name:'C',pair:pair([shared,hidden])}],veilAllowedById:{S:['shared'],C:['shared','hidden']}});
assert.equal(JSON.stringify(out.explicitTopicIds),JSON.stringify(['shared']));
assert.equal(JSON.stringify(out.recommendations[0].coverage),JSON.stringify({covered:1,total:1,uncoveredTopicIds:[]}));
assert.ok(!JSON.stringify(out).includes('hidden')); assert.equal(out.recommendations[0].counts.affinity,1);
// HOLD 2: unscoped canonicalScores suppressed even when all hidden.
out=ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([shared],{cross:88})}],
 veilAllowedById:{S:[],C:['shared']}});
assert.equal(out.recommendations[0].canonicalScores,null); assert.equal(out.recommendations[0].qualified,false);
// HOLD: derived/group unsupported, evidence not read.
out=ev({role:'indaba-enriching',subject,candidates:[{id:'G',uuid:'u-g',name:'Group',sourceClass:'derived-group',pair:pair([shared])}],
 veilAllowedById:{S:['shared'],G:['shared']}});
assert.equal(out.recommendations[0].unsupported,true); assert.equal(out.recommendations[0].evidence.length,0);
// HOLD: role-specific ordering — tension-only bulk cannot outrank affinity for Fireside.
const tensionOnly=Array.from({length:4},(_,i)=>rec({id:'t'+i,label:'T'+i,agreement:.1,
 ratings:{a:{give:-80,receive:-80,giveKnown:true,receiveKnown:true},b:{give:80,receive:80,giveKnown:true,receiveKnown:true}},
 deliberative:{AtoB:50,BtoA:50},
 receptivityA:{intensity:70},receptivityB:{intensity:70},straight:{lineA:-80,lineB:80}}));
const aff2=rec({id:'aff2',label:'Aff2'});
out=ev({role:'fireside-companion',stanceSkin:false,subject,candidates:[
 {id:'T',uuid:'u-t',name:'TensionBulk',pair:pair([shared,...tensionOnly])},
 {id:'A',uuid:'u-a',name:'Affinity',pair:pair([shared,aff2])}],
 veilAllowedById:{S:['shared','aff2','t0','t1','t2','t3'],T:['shared','t0','t1','t2','t3'],A:['shared','aff2']}});
assert.equal(out.recommendations[0].id,'A','role evidence ordering');
assert.equal(out.recommendations[0].evidenceSufficiency,'sufficient');
// Fantasy distinguished: fantasy-flagged topic does not qualify as actual.
const fant=Object.assign({},shared,{id:'fant',label:'Fant',countClass:'fantasy',flags:{fantasyBy:['S']}});
out=ev({role:'fireside-companion',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([fant])}],
 veilAllowedById:{S:['fant'],C:['fant']}});
assert.equal(out.recommendations[0].qualified,false);
// Canonical eligibleCategoriesById preferred over duplicated logic.
const cp=pair([shared]); cp.eligibleCategoriesById={};
out=ev({role:'fireside-companion',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:cp}],
 veilAllowedById:{S:['shared'],C:['shared']}});
assert.equal(out.recommendations[0].qualified,false,'canonical eligibility governs');
// Hidden annotation/rating noninterference incl. order/aggregate/labels.
const mk2=(h)=>ev({role:'indaba-enriching',subject,candidates:[
 {id:'C',uuid:'u-c',name:'C',pair:pair([shared,h],{cross:99})},
 {id:'D',uuid:'u-d',name:'D',pair:pair([shared])}],
 veilAllowedById:{S:['shared'],C:['shared','hidden'],D:['shared']}});
assert.equal(JSON.stringify(mk2(hidden)),JSON.stringify(mk2(Object.assign({},hidden,{label:'Other',agreement:0,careA:0}))));

// HOLD: mock panel refresh — mount with no profiles, load later, Evaluate refreshes.
(function(){
  class El{
    constructor(tag){this.tagName=tag;this.children=[];this.options=[];this._innerHTML='';this.textContent='';this.listeners={};this._value=undefined;this.selected=false;}
    set innerHTML(v){this._innerHTML=v;this.children=[];this.options=[];this._byId={};
      for(const m of String(v).matchAll(/id="([^"]+)"/g)){const e=new El('div');e.id=m[1];this._byId[m[1]]=e;this.children.push(e);}}
    get innerHTML(){return this._innerHTML;}
    appendChild(c){this.children.push(c);if(c.tagName==='option')this.options.push(c);return c;}
    querySelector(sel){return this._byId&&this._byId[sel.slice(1)];}
    addEventListener(ev,fn){(this.listeners[ev]=this.listeners[ev]||[]).push(fn);}
    fire(ev){(this.listeners[ev]||[]).forEach(f=>f());}
    set value(v){this._value=v;} get value(){return this._value!==undefined?this._value:(this.options[0]&&this.options[0].value);}
    get selectedOptions(){return this.options.filter(o=>o.selected);}
  }
  const host=new El('section'); let panel=null;
  const doc={readyState:'complete',
    getElementById:id=>id==='scribeChoiceDialog'?host:(panel&&panel.id===id?panel:null),
    createElement:tag=>{const e=new El(tag);if(tag==='section')panel=e;return e;}};
  let profiles=[];
  const bridge={profiles:()=>profiles,topics:()=>[{id:'shared',label:'Shared'}],
    veilAllowedTopicIds:()=>['shared'],stanceSkin:()=>true,
    scopedPair:()=>pair([shared])};
  const ctx2=vm.createContext({window:{__sxCastBuilderHost:bridge},document:doc,console});
  vm.runInContext(fs.readFileSync('app/js/modules/10g-cast-builder-evaluate.js','utf8'),ctx2);
  const subj=panel.querySelector('#castBuilderSubject');
  assert.equal(subj.options.length,0,'mount with no profiles');
  profiles=[{id:'S',uuid:'u-s',name:'Subject',sourceClass:'loaded-profile'},
            {id:'C',uuid:'u-c',name:'Cand',sourceClass:'loaded-profile'},
            {id:'G',uuid:'u-g',name:'Group',sourceClass:'derived-group'}];
  panel.querySelector('#castBuilderRun').fire('click');
  assert.equal(subj.options.length,2,'refresh on Evaluate; derived excluded');
  const results=panel.querySelector('#castBuilderResults');
  assert.ok(results.children.some(li=>String(li.textContent).includes('Cand')),'candidate evaluated after late load');
  assert.ok(panel.querySelector('#castBuilderTopics').options.length===1,'explicit topic selector populated');
})();

console.log('Cast Builder Evaluate fixtures passed: counterpoint tier gate, zero receptivity, Veil scope leakage, explicit coverage/unknown, sparse selectable, same-name uuid identity, canonical invariance, determinism, HOLD scope/dedupe/disclosure/derived/role-order/fantasy/canonical-categories.');
