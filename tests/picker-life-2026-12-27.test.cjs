const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
function render(hist){
 const ctx={location:{hostname:'flex.capades.io',search:''},URLSearchParams,localStorage:{_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=v}}};
 ctx.window=ctx;ctx.self=ctx;
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync('app/js/skin-catalog.js','utf8'),ctx);
 ctx.Vi=()=>'p1';
 ctx.SX.__sxConversationHistory={p1:hist};
 const m={innerHTML:''};ctx.SX.SX_RENDER_SKIN_MENU(m,'flexcapades');return m.innerHTML;
}
test('picker row shows carried thread, last visit, drift; category counts carried',()=>{
 const h=render({
  structured:[
   {kind:'question',text:'Who sets the rules <here>?',status:'open',skin:'linguacapades',at:'2026-12-20T10:00:00Z'},
   {kind:'correction',text:'never carried',status:'open',skin:'linguacapades',at:'2026-12-21T10:00:00Z'},
   {kind:'commitment',text:'done thing',status:'done',skin:'vocapades',at:'2026-12-19T10:00:00Z'}],
  storyBeats:[{skin:'vocapades',at:'2026-12-18T10:00:00Z'}],
  drift:[
   {topic:'a',skin:'linguacapades',at:'2026-12-10T10:00:00Z'},
   {topic:'b',skin:'linguacapades',at:'2026-12-20T10:00:00Z'}]});
 assert.ok(h.includes('skin-carried'));assert.ok(h.includes('carried: Who sets the rules &lt;here&gt;?'));
 assert.ok(!h.includes('never carried'));assert.ok(!h.includes('done thing'));
 assert.ok(h.includes('last here 2026-12-21'));assert.ok(h.includes('drift on 2 topics'));
 assert.ok(h.includes('last here 2026-12-19'));
 assert.ok(h.includes('1 carried'));
 assert.equal([...h.matchAll(/data-skin="/g)].length,38);
});
test('no record, no life lines — picker stays a clean catalog',()=>{
 const h=render({structured:[],storyBeats:[],drift:[]});
 assert.ok(!h.includes('skin-carried'));assert.ok(!h.includes('skin-life'));
});
test('compare button retired from prominence, still reachable',()=>{
 const s=fs.readFileSync('app/html/04-profile.html','utf8');
 assert.ok(s.includes('id="openOpener"'));assert.ok(s.includes('compare-quiet'));
 assert.ok(s.indexOf('id="openOpener"')>s.indexOf('id="shareOverlapBtn"'));
 const css=fs.readFileSync('app/css/components/04-header-navigation-skins.css','utf8');
 assert.ok(css.includes('.skin-carried'));assert.ok(css.includes('#openOpener'));
});
