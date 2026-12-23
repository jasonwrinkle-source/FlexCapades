const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const ctx=vm.createContext({window:{},console});
vm.runInContext(fs.readFileSync('app/js/modules/10g0-cast-builder-group-builder.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('app/js/modules/10g1-cast-builder-evaluate-core.js','utf8'),ctx);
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
assert.ok(out.recommendations[0].evidence.every(e=>e.intention==='recorded-preference'),'absence of fantasy flag never asserts actual intention');
// Scout targets: group/roster identity rides through ranking so
// archetype, sample, and roster-pack results present comparably
// beside opened profiles, full names intact.
out=ev({role:'indaba-enriching',subject,candidates:[
 {id:'sample:the-forever-gm',name:'The Forever GM',group:'archetype',sourceClass:'archetype-reference',pair:pair([shared])},
 {id:'sample:pack-member',name:'Pack Member',group:'roster',rosterName:'Friday Knights',sourceClass:'roster-member',pair:pair([shared])}],
 veilAllowedById:{S:['shared'],'sample:the-forever-gm':['shared'],'sample:pack-member':['shared']}});
assert.equal(out.recommendations.find(r=>r.id==='sample:the-forever-gm').group,'archetype');
assert.equal(out.recommendations.find(r=>r.id==='sample:the-forever-gm').name,'The Forever GM');
assert.equal(out.recommendations.find(r=>r.id==='sample:pack-member').rosterName,'Friday Knights');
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
      for(const m of String(v).matchAll(/id="([^"]+)"/g)){const e=new El('div');e.id=m[1];this._byId[m[1]]=e;this.children.push(e);}
      if(this._byId.castBuilderTopics){this._byId.castBuilderTopics.hidden=true;
        const wrap=new El('span');wrap.className='cast-builder-topics';
        wrap.children=[this._byId.castBuilderTopicsBtn,this._byId.castBuilderTopics].filter(Boolean);
        this.children.push(wrap);}}
    get innerHTML(){return this._innerHTML;}
    appendChild(c){this.children.push(c);if(c.tagName==='option')this.options.push(c);return c;}
    setAttribute(k,v){(this.attrs=this.attrs||{})[k]=v;}
    contains(el){return el===this||this.children.some(c=>c===el||(c.contains&&c.contains(el)));}
    querySelector(sel){
      if(sel.startsWith('.')){ // class lookup over descendants (topics wrap)
        const cls=sel.slice(1),find=el=>el.children.flatMap(c=>[c,...(c.children?find(c):[])]);
        return find(this).find(e=>String(e.className||'').split(' ').includes(cls))||this._byId&&this._byId.castBuilderTopics;
      }
      return this._byId&&this._byId[sel.slice(1)];}
    querySelectorAll(sel){
      const find=el=>el.children.flatMap(c=>[c,...(c.children?find(c):[])]);
      const all=find(this);
      if(sel==='input[type=checkbox]:checked')return all.filter(e=>e.tagName==='input'&&e.type==='checkbox'&&e.checked);
      if(sel==='input[type=checkbox]')return all.filter(e=>e.tagName==='input'&&e.type==='checkbox');
      return [];}
    addEventListener(ev,fn){(this.listeners[ev]=this.listeners[ev]||[]).push(fn);}
    fire(ev){(this.listeners[ev]||[]).forEach(f=>f());}
    set value(v){this._value=v;} get value(){return this._value!==undefined?this._value:(this.options[0]&&this.options[0].value);}
    get selectedOptions(){return this.options.filter(o=>o.selected);}
  }
  const host=new El('section'); let panel=null;
  const docListeners={};
  const doc={readyState:'complete',
    addEventListener:(ev,fn)=>{(docListeners[ev]=docListeners[ev]||[]).push(fn);},
    createTextNode:text=>({tagName:'#text',textContent:text,children:[]}),
    getElementById:id=>id==='scribeChoiceDialog'?host:(panel&&panel.id===id?panel:null),
    createElement:tag=>{const e=new El(tag);if(tag==='section')panel=e;return e;}};
  let timerFn=null;
  let profiles=[], veilIds=['shared'], topicsSubject=null;
  const bridge={profiles:()=>profiles,topics:(subjectId)=>{topicsSubject=subjectId;return [{id:'shared',label:'Shared'}];},
    veilAllowedTopicIds:()=>veilIds,stanceSkin:()=>true,
    scopedPair:()=>pair([shared])};
  const ctx2=vm.createContext({window:{__sxCastBuilderHost:bridge},document:doc,console,
    setInterval:fn=>{timerFn=fn;return 1;}});
  vm.runInContext(fs.readFileSync('app/js/modules/10g0-cast-builder-group-builder.js','utf8'),ctx2);
  vm.runInContext(fs.readFileSync('app/js/modules/10g1-cast-builder-evaluate-core.js','utf8'),ctx2);
  vm.runInContext(fs.readFileSync('app/js/modules/10g-cast-builder-evaluate.js','utf8'),ctx2);
  const subj=panel.querySelector('#castBuilderSubject');
  assert.equal(subj.options.length,0,'mount with no profiles');
  profiles=[{id:'S',uuid:'u-s',name:'Subject',sourceClass:'loaded-profile'},
            {id:'C',uuid:'u-c',name:'Cand',sourceClass:'loaded-profile'},
            {id:'G',uuid:'u-g',name:'Group',sourceClass:'derived-group'}];
  timerFn(); // roster timer: initial roster populates without interaction
  assert.equal(subj.options.length,2,'timer refresh; derived excluded');
  panel.querySelector('#castBuilderRun').fire('click'); // first click must evaluate, not be swallowed
  const results=panel.querySelector('#castBuilderResults');
  assert.ok(results.children.some(li=>String(li.textContent).includes('Cand')),'candidate evaluated after late load');
  const topicBoxes=panel.querySelector('#castBuilderTopics').querySelectorAll('input[type=checkbox]');
  assert.equal(topicBoxes.length,1,'explicit topics multi-select pull-down populated');
  assert.equal(topicBoxes[0].value,'shared');
  // Pull-down opens, selection feeds Evaluate scope, outside pointerdown closes.
  const topicBtn=panel.querySelector('#castBuilderTopicsBtn'), topicMenu=panel.querySelector('#castBuilderTopics');
  topicBtn.fire('click'); assert.equal(topicMenu.hidden,false,'pull-down opens');
  topicBoxes[0].checked=true; topicMenu.fire('change');
  assert.ok(topicBtn.textContent.includes('1 selected'),'button shows selection count');
  (docListeners.pointerdown||[]).forEach(f=>f({target:new El('div')}));
  assert.equal(topicMenu.hidden,true,'outside pointerdown closes pull-down');
  panel.querySelector('#castBuilderRun').fire('click');
  assert.ok(results.children.some(li=>String(li.textContent).includes('explicit coverage 1/1')),
    'selected explicit topic bounds Evaluate scope');
  assert.equal(topicsSubject,'S','topic labels requested for subject scope only');
  // Stale results clear on Veil/scope change and on profile close.
  veilIds=[]; timerFn();
  assert.equal(results.children.length,0,'scope change clears stale results');
  veilIds=['shared']; panel.querySelector('#castBuilderRun').fire('click');
  assert.ok(results.children.length>0,'results render again');
  profiles=profiles.filter(p=>p.id==='S'); timerFn();
  assert.equal(results.children.length,0,'profile close clears stale results');
  assert.equal(subj.options.length,1,'closed profile leaves roster');
})();

// Retest HOLD: inherited boundary through the REAL host bridge +
// canonical pair eligibility (05b1a/05b1b), Zy provenance, and
// private imported/custom label filtering.
(function(){
  const meta={leaf:{id:'leaf',label:'Leaf',branch:'Branch',parentId:'sub1'},
    plain:{id:'plain',label:'Plain',branch:'Branch',parentId:'cat1'},
    sub1:{id:'sub1',label:'Sub',branch:'Branch',kind:'Subcategory',parentId:'cat1'},
    cat1:{id:'cat1',label:'Branch',branch:'Branch',kind:'Category',parentId:null}};
  const allIds=['leaf','plain','customLeaf','candPrivate'];
  const veilHidden=new Set();
  const hctx=vm.createContext({console,
    window:{__SX_ACTIVE_SKIN:'sexcapades',SEXCAPADES_SAMPLE_PROFILES:{
      'catalog-key-1':{kind:'sample',name:'Catalog One'},
      'local-key':{kind:'sample',name:'Local One',local:true},
      'arch-key':{kind:'archetype',name:'Arch One'},
      U:{kind:'archetype',name:'Direct Id Trap'}}},
    vt:{},Qe:{},Je:{},et:{},tt:{},at:{},ft:{},Xe:{A:'A',B:'B',L:'L',R:'R',U:'U'},
    profileUuids:{},sampleProfileFlags:{U:true},
    Zy:{'catalog-key-1':'B','local-key':'L','arch-key':'R'},
    Ue:new Set(),sxNodeRegistry:{},
    // Taxonomy-only lookup, as in production sxNodeById (searches
    // the skin taxonomy h, never the painted registry/imports).
    sxNodeById:id=>meta[id]||null,
    sxAllTopicIds:()=>allIds.slice(),
    sxActiveProfileId:()=>'A',isSubId:id=>id==='sub1',__sxErrLog:()=>{},
    sxCollectAllImports:()=>Object.values(hctx.at).flatMap(m=>Object.values(m||{})),
    catId:x=>'cat-'+x,isCatId:x=>x==='cat1',
    sxWidgetConfig:()=>({keys:['give','receive']}),
    sxTopicPassesVeil:(id,p)=>!veilHidden.has(p+':'+id),
    sxProfileById:id=>({id,name:id,ratings:hctx.vt[id],annotations:hctx.Qe[id],
      fantasyOnly:hctx.Je[id],alreadyTried:hctx.et[id],importedChildren:hctx.at[id]}),
    sxLivePair:()=>null,sxHeatDisplayFor:()=>0,sxVeilFor:()=>50,sxClampVeilThreshold:x=>x});
  // Real node resolution (02o1): sxResolveNode/sxNodeRecord/
  // sxNodeAncestorIds verbatim, so registry semantics are the
  // production ones, not a canonical-only stub.
  const nodeSrc=fs.readFileSync('app/js/modules/02o1-node-engine.js','utf8');
  vm.runInContext(nodeSrc.slice(nodeSrc.indexOf('function sxResolveNode'),
    nodeSrc.indexOf('function sxNodeChildrenIds')),hctx);
  vm.runInContext(fs.readFileSync('app/js/modules/05b1aa-sync-metrics-normalize-pole-match.js','utf8')+fs.readFileSync('app/js/modules/05b1ab-sync-metrics-group-play-reveal.js','utf8'),hctx);
  vm.runInContext(fs.readFileSync('app/js/modules/05b1b-pair-compute.js','utf8'),hctx);
  const feudSrc=fs.readFileSync('app/js/modules/05b1-sync-compute.js','utf8');
  vm.runInContext(feudSrc.slice(feudSrc.indexOf('function sxSplitMagnitude'),
    feudSrc.indexOf('// Receptivity signs on one shared straight-register record')),hctx);
  hctx.sxTopicWeight=()=>1; hctx.sxCatalogCount=()=>allIds.length; hctx.sxLivePair=()=>null;
  const put=(id,ratings)=>{hctx.vt[id]=ratings;hctx.Qe[id]={};hctx.Je[id]={};hctx.et[id]={};hctx.tt[id]={};hctx.at[id]={};};
  const R={give:90,receive:90};
  put('A',{leaf:R,plain:R,customLeaf:R,candPrivate:R});
  put('B',{leaf:R,plain:R,customLeaf:R,candPrivate:R});
  put('L',{}); put('R',{}); put('U',{});
  hctx.at.A={customLeaf:{id:'customLeaf',label:'Mine',parentId:'customParent'},
             customParent:{id:'customParent',label:'Mine Parent',parentId:'sub1'}};
  hctx.at.B={customLeaf:{id:'customLeaf',label:'Secret Colliding Label',parentId:'customParentB'},
             customParentB:{id:'customParentB',label:'B Parent',parentId:'sub1'},
             leaf:{id:'leaf',label:'Secret Leaf Label',parentId:'customParentB'},
             candPrivate:{id:'candPrivate',label:'Secret Candidate Topic',parentId:'sub1'}};
  // Paint semantics (03e4a): registry = taxonomy, then EVERY
  // profile's imported children overwriting by id. Candidate B's
  // private imports therefore sit in the shared registry under
  // candPrivate, customLeaf, and even canonical leaf.
  hctx.sxNodeRegistry=Object.assign({},meta,hctx.at.A,hctx.at.B);
  assert.equal(hctx.sxNodeRegistry.candPrivate.label,'Secret Candidate Topic','registry really holds candidate-private import');
  assert.equal(hctx.sxNodeRegistry.leaf.label,'Secret Leaf Label','registry really holds same-ID private substitution');
  const host=hctx.window.__sxCastBuilderHost;
  const cats=(a,b,ids)=>host.scopedPair(a,b,ids).eligibleCategoriesById;
  // Baseline eligible, then branch limit with Veil OFF still binds.
  assert.ok((cats('A','B',['leaf']).leaf||[]).includes('affinity'),'baseline affinity');
  hctx.Qe.B={sub1:'limit'};
  let pair=host.scopedPair('A','B',['leaf']);
  assert.equal(pair.eligibleCategoriesById.leaf,undefined,'ancestor limit binds with Veil off');
  assert.equal(pair.topicsById.leaf.limiters.length,1);
  assert.equal(pair.topicsById.leaf.outcome,'limit-blocked');
  assert.ok(!JSON.stringify(pair).includes('Sub'),'ancestor name not disclosed');
  // Ancestor not-interested binds.
  hctx.Qe.B={cat1:'notinterested'};
  pair=host.scopedPair('A','B',['leaf']);
  assert.equal(pair.eligibleCategoriesById.leaf,undefined,'ancestor not-interested binds');
  assert.ok(pair.topicsById.leaf.flags.notInterested.includes('B'));
  // Ancestor favorite preserved; ancestor limit overrides it.
  hctx.Qe.B={sub1:'favorite'};
  pair=host.scopedPair('A','B',['leaf']);
  assert.ok(pair.topicsById.leaf.flags.favoriteBy.includes('B'),'ancestor favorite preserved');
  hctx.Qe.B={sub1:'favorite',cat1:'limit'};
  pair=host.scopedPair('A','B',['leaf']);
  assert.ok(!pair.topicsById.leaf.flags.favoriteBy.includes('B'),'ancestor limit cancels favorite');
  assert.equal(pair.eligibleCategoriesById.leaf,undefined);
  // Ancestor fantasy + tried preserved in canonical record;
  // fantasy never qualifies through evaluate.
  hctx.Qe.B={}; hctx.Je.B={sub1:true}; hctx.et.B={cat1:true};
  pair=host.scopedPair('A','B',['leaf']);
  assert.ok(pair.topicsById.leaf.flags.fantasyBy.includes('B'),'ancestor fantasy preserved');
  assert.ok(pair.topicsById.leaf.flags.triedBy.includes('B'),'ancestor tried preserved');
  out=ev({role:'fireside-companion',subject:{id:'A',uuid:'u-a',name:'A'},
    candidates:[{id:'B',uuid:'u-b',name:'B',pair}],
    veilAllowedById:{A:['leaf'],B:['leaf']}});
  assert.equal(out.recommendations[0].qualified,false,'inherited fantasy does not qualify');
  hctx.Je.B={}; hctx.et.B={};
  // Nested custom ancestry: limit on candidate custom parent binds.
  hctx.Qe.B={customParentB:'limit'};
  pair=host.scopedPair('A','B',['customLeaf']);
  assert.equal(pair.eligibleCategoriesById.customLeaf,undefined,'nested custom ancestor limit binds');
  assert.equal(pair.topicsById.customLeaf.label,'Mine','subject label used');
  assert.ok(!JSON.stringify(pair).includes('B Parent'),'custom ancestor label not disclosed');
  hctx.Qe.B={};
  // Private candidate custom topic: absent from subject selector,
  // subject scope, and pair evidence; present for its owner.
  assert.ok(!host.topics('A').some(t=>t.id==='candPrivate'||t.label.includes('Secret')));
  assert.ok(host.topics('A').some(t=>t.id==='customLeaf'&&t.label==='Mine'),'subject own custom topic selectable');
  assert.ok(!host.veilAllowedTopicIds('A').includes('candPrivate'));
  assert.ok(host.topics('B').some(t=>t.id==='candPrivate'),'owner sees own custom topic');
  assert.deepEqual(Object.keys(host.scopedPair('A','B',['candPrivate']).topicsById),[]);
  // Retest2: painted-registry private imports never pass as
  // canonical, and same-ID private labels never substitute for
  // canonical or subject-owned labels in selector/scope/pair.
  assert.ok(!JSON.stringify(host.topics('A')).includes('Secret'),'no private label in subject selector');
  assert.equal(host.topics('A').find(t=>t.id==='leaf').label,'Leaf','canonical label, not registry substitution');
  assert.equal(host.topics('A').find(t=>t.id==='customLeaf').label,'Mine','subject-owned label, not candidate collision');
  pair=host.scopedPair('A','B',['leaf','customLeaf']);
  assert.equal(pair.topicsById.leaf.label,'Leaf');
  assert.equal(pair.topicsById.customLeaf.label,'Mine');
  assert.ok(!JSON.stringify(pair).includes('Secret'),'no private label in pair evidence');
  // Subject ancestry resolves through subject-owned parents
  // despite the registry holding candidate's colliding version.
  hctx.Qe.A={customParent:'limit'};
  pair=host.scopedPair('A','B',['customLeaf']);
  assert.equal(pair.eligibleCategoriesById.customLeaf,undefined,'subject custom ancestor limit binds');
  hctx.Qe.A={};
  // Subject Veil hides leaf from selector and scope.
  veilHidden.add('A:leaf');
  assert.ok(!host.topics('A').some(t=>t.id==='leaf'),'Veil-hidden topic label not in selector');
  assert.ok(!host.veilAllowedTopicIds('A').includes('leaf'));
  veilHidden.clear();
  // Zy catalog provenance: key != runtime id still verified;
  // local distinguished; direct-id registry match ignored.
  const prov=Object.fromEntries(host.profiles().map(p=>[p.id,p.sourceClass]));
  assert.equal(prov.B,'catalog-sample'); assert.equal(prov.L,'local-sample');
  assert.equal(prov.R,'archetype-reference'); assert.equal(prov.U,'sample-unverified');
  assert.equal(prov.A,'loaded-profile');
})();

console.log('Cast Builder Evaluate fixtures passed: counterpoint tier gate, zero receptivity, Veil scope leakage, explicit coverage/unknown, sparse selectable, same-name uuid identity, canonical invariance, determinism, HOLD scope/dedupe/disclosure/derived/role-order/fantasy/canonical-categories, inherited-boundary host bridge, Zy provenance, private labels, stale-result clearing, recorded-preference.');
