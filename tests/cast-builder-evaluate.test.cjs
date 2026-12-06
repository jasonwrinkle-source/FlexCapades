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
assert.equal(out.recommendations[0].canonicalScores.cross,42);
// Scope leakage: hidden topic changes cannot alter output.
const hidden=rec({id:'hidden',label:'Hidden'});
const mk=(h)=>ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:pair([shared,h])}],
  veilAllowedById:{S:['shared'],C:['shared','hidden']}});
assert.equal(JSON.stringify(mk(hidden).recommendations),JSON.stringify(mk(Object.assign({},hidden,{agreement:0,careA:0})).recommendations));
assert.ok(!JSON.stringify(mk(hidden)).includes('Hidden'));
// Explicit topics bound scope; unknown disclosed; coverage tuple.
out=ev({role:'story-embodiment',subject,explicitTopicIds:['shared','missing'],candidates:[
 {id:'C',uuid:'u-c',name:'C',pair:pair([shared,opposed])}]});
assert.equal(JSON.stringify(out.recommendations[0].coverage),JSON.stringify({covered:1,total:2,uncoveredTopicIds:['missing']}));
assert.equal(JSON.stringify(out.recommendations[0].unknownTopicIds),JSON.stringify(['missing']));
// Sparse/unknown: insufficient, still selectable, no negative score fields.
out=ev({role:'fireside-companion',subject,candidates:[{id:'E',uuid:'u-e',name:'Empty',pair:pair([])}]});
assert.equal(out.recommendations[0].insufficientEvidence,true);
assert.equal(out.recommendations[0].selectable,true);
assert.ok(!('score' in out.recommendations[0]));
// Same-name distinct by uuid; duplicate uuid deduped; subject excluded.
out=ev({role:'indaba-enriching',subject,candidates:[
 {id:'A',uuid:'u-1',name:'Same',pair:pair([shared])},
 {id:'B',uuid:'u-2',name:'Same',pair:pair([shared])},
 {id:'A2',uuid:'u-1',name:'Same',pair:pair([shared])},
 {id:'S2',uuid:'u-s',name:'Subject',pair:pair([shared])}]});
assert.equal(out.recommendations.length,2); assert.equal(out.duplicatesDropped,1);
// Canonical scores invariance: input pair not mutated.
const p=pair([shared],{cross:7,straight:9}); const before=JSON.stringify(p);
ev({role:'indaba-enriching',subject,candidates:[{id:'C',uuid:'u-c',name:'C',pair:p}]});
assert.equal(JSON.stringify(p),before);
// Deterministic ordering regardless of candidate order.
const cands=[{id:'B',uuid:'u-b',name:'Beta',pair:pair([shared])},{id:'A',uuid:'u-a',name:'Alpha',pair:pair([shared])}];
assert.equal(JSON.stringify(ev({role:'indaba-enriching',subject,candidates:cands}).recommendations.map(r=>r.id)),
                 JSON.stringify(ev({role:'indaba-enriching',subject,candidates:[...cands].reverse()}).recommendations.map(r=>r.id)));
console.log('Cast Builder Evaluate fixtures passed: counterpoint tier gate, zero receptivity, Veil scope leakage, explicit coverage/unknown, sparse selectable, same-name uuid identity, canonical invariance, determinism.');
