const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('app/js/modules/10e-setter-ai-byok.js','utf8');
const roomCode = src.slice(src.indexOf('(function initStewardRoom()'),src.indexOf('// Negotiation guide panel init'));
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) {
    const el = {value:'',checked:false,disabled:false,hidden:false,selectedIndex:-1,children:[],listeners:{},attrs:{},showModalCalls:0,replaceChildren(){this.children=[];},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},hasAttribute(k){return k in this.attrs;},click(){if(typeof this.onclick==='function')this.onclick();}};
    // #stewardRoom is a <section class="sx-app-view">, NOT a <dialog>, so it
    // must NOT expose showModal()/close() in the mock either.
    if (id !== 'stewardRoom') {
      el.showModal = function(){this.open=true;this.showModalCalls++;};
      el.close = function(){this.open=false;};
    }
    nodes.set(id, el);
  }
  return nodes.get(id);
}
const requests=[];let paused=0, importDialogOpens=0;
const data={nextRev:1,operation:'cross',names:['A','B'],disclosure:'0 private notes',guideText:'guide'};
const sxDialogMock={open:d=>{d.hidden=false;d.setAttribute('open','');d.open=true;},close:d=>{d.removeAttribute('open');d.hidden=true;d.open=false;},openById:id=>sxDialogMock.open(node(id)),closeById:id=>sxDialogMock.close(node(id))};
const ctx={document:{getElementById:node,createElement:()=>({children:[],listeners:{},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;}}),createTextNode:s=>s},window:{SX:{sxSceneStewardPromptData:()=>data,sxBuildSceneStewardPrompt:()=> 'safe system prompt',sxPauseGuideIfRunning:()=>paused++,sxDialog:sxDialogMock,sxStewardEngine:{extractDelimitedGuideBlock:()=>null,getGuideState:()=>({text:'guide'}),openImportDialog:()=>{importDialogOpens++;}}},confirm:()=>true,alert:()=>{}},guideText:{value:'guide'},negGuideParticipantIds:()=>['a','b'],getActiveProvider:()=> 'openai',modelSelect:{value:'model'},core:{resolveApiKey:async()=> 'test',streamTextGeneration:async p=>{requests.push(p);return {totalText:'A useful question',hitTokenLimit:false};}},AbortController,setTimeout,clearTimeout};
vm.runInNewContext(roomCode,ctx);
const e=k=>node('stewardRoom'+k);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const freshData=()=>({...data,names:[...data.names]});
function startRoom(){node('setterOpenStewardRoom').onclick();e('Consent').checked=true;e('Start').onclick();assert.equal(e('Active').hidden,false);}
function assertCleared(){assert.equal(e('Active').hidden,true);assert.equal(e('Consent').checked,false);assert.equal(e('Review').disabled,true);assert.equal(e('Start').disabled,true);assert.equal(e('Transcript').textContent,'');assert.equal(e('Confirmations').children.length,0);assert.equal(e('Disclosure').textContent,'');assert.equal(e('Provider').textContent,'');}
(async()=>{
 node('setterOpenStewardRoom').onclick();
 e('Start').onclick();assert.equal(e('Active').hidden,true);
 e('Consent').checked=true;e('Start').onclick();assert.equal(e('Active').hidden,false);
 e('Speaker').value='A';e('Turn').value='A question';e('Send').onclick();assert.equal(requests.length,0);
 e('Speaker').value='B';e('Pass').onclick();assert.equal(requests.length,0);
 e('Ask').onclick();await new Promise(r=>setTimeout(r,10));assert.equal(requests.length,1);
 assert.match(requests[0].messages[0].content,/A: A question\nB: Pass/);
 assert.equal(requests[0].systemPrompt,'safe system prompt');
 assert.equal(e('Review').disabled,true);
 // Long context stays usable and explicitly disclaims omitted consent.
 for(let i=0;i<14;i++){e('Speaker').value='A';e('Turn').value='turn '+i;e('Send').onclick();}
 e('Summary').value='Group-reviewed recap';e('Ask').onclick();await new Promise(r=>setTimeout(r,10));
 assert.match(requests.at(-1).messages[0].content,/Earlier turns omitted/);
 assert.match(requests.at(-1).messages[0].content,/not authorization/);
 assert.doesNotMatch(requests.at(-1).messages[0].content,/A: A question/);
 // A machine block is merely a proposal; every named checkbox is required.
 ctx.window.SX.sxStewardEngine.extractDelimitedGuideBlock=()=>({delimited:true,revision:1,parsed:{steps:[{}]}});
 ctx.core.streamTextGeneration=async()=>({totalText:'<<<SENTINEL_CHANGELOG_END>>>',hitTokenLimit:false});
 e('Ask').onclick();await new Promise(r=>setTimeout(r,10));
 assert.equal(e('Review').disabled,true);
 const checks=e('Confirmations').children.map(x=>x.children[0]);
 assert.equal(checks.length,2);
 checks[0].checked=true;checks[0].listeners.change();assert.equal(e('Review').disabled,true);
 checks[1].checked=true;checks[1].listeners.change();assert.equal(e('Review').disabled,false);
 e('Summary').listeners.input();assert.equal(e('Review').disabled,true);
 e('Stop').onclick();assert.equal(paused,1);assert.equal(e('Transcript').textContent,'');
 assert.equal(e('Consent').checked,false);assert.equal(e('Active').hidden,true);
 // The displayed disclosure is a snapshot, not a permanent authorization.
 let current=freshData(), sends=0;
 ctx.window.SX.sxSceneStewardPromptData=()=>current;
 ctx.core.streamTextGeneration=async()=>{sends++;return {totalText:'<<<SENTINEL_CHANGELOG_END>>>',hitTokenLimit:false};};
 startRoom();
 current={...freshData(),operation:'straight'};
 e('Ask').onclick();await settle();
 assert.equal(sends,0);assertCleared();assert.match(e('Status').textContent,/Disclosure changed/);

 // A context change during key resolution must prevent provider egress too.
 current=freshData();startRoom();const key=defer();ctx.core.resolveApiKey=()=>key.promise;
 e('Ask').onclick();current={...freshData(),names:['A','C']};key.resolve('test');await settle();
 assert.equal(sends,0);assertCleared();assert.match(e('Status').textContent,/before sending/);
 ctx.core.resolveApiKey=async()=> 'test';

 // Context change while the actual provider request is pending: forbid proposal display.
 current=freshData();startRoom();const reply=defer();let signal;
 ctx.core.streamTextGeneration=({signal:s})=>{sends++;signal=s;return reply.promise;};
 e('Ask').onclick();await settle();assert.equal(sends,1);assert.equal(e('Ask').disabled,true);
 current={...freshData(),disclosure:'Changed authorized scope'};
 reply.resolve({totalText:'<<<SENTINEL_CHANGELOG_END>>>',hitTokenLimit:false});await settle();
 assert.equal(signal.aborted,true);assertCleared();assert.match(e('Status').textContent,/while awaiting reply/);

 // A changed context after named sign-off cannot reach Sentinel import.
 current=freshData();startRoom();
 ctx.core.streamTextGeneration=async()=>({totalText:'<<<SENTINEL_CHANGELOG_END>>>',hitTokenLimit:false});
 e('Ask').onclick();await settle();
 const finalChecks=e('Confirmations').children.map(x=>x.children[0]);
 assert.equal(finalChecks.length,2);
 for(const c of finalChecks){c.checked=true;c.listeners.change();}
 assert.equal(e('Review').disabled,false);
 current={...freshData(),nextRev:2};e('Review').onclick();assertCleared();
 assert.equal(node('stewardImportInput').value,'');
 assert.equal(importDialogOpens,0);

 // Happy-path Review revised guide: unchanged context + all confirmations
 // closes the <section id="stewardRoom"> view via closeRoomView() (never
 // dlg.close()) and hands the proposal to Sentinel import.
 current=freshData();startRoom();
 ctx.core.streamTextGeneration=async()=>({totalText:'<<<SENTINEL_CHANGELOG_END>>>',hitTokenLimit:false});
 e('Ask').onclick();await settle();
 const happyChecks=e('Confirmations').children.map(x=>x.children[0]);
 assert.equal(happyChecks.length,2);
 for(const c of happyChecks){c.checked=true;c.listeners.change();}
 assert.equal(e('Review').disabled,false);
 assert.doesNotThrow(()=>e('Review').onclick());
 assert.equal(e('Active').hidden,true);
 assert.equal(e('Consent').checked,false);
 assert.equal(e('Review').disabled,true);
 assert.equal(e('Transcript').textContent,'');
 assert.equal(e('Confirmations').children.length,0);
 assert.equal(e('').open,false);
 assert.equal(e('').hidden,true);
 assert.equal(e('').hasAttribute('open'),false);
 assert.equal(node('stewardImportInput').value,'<<<SENTINEL_CHANGELOG_END>>>');
 assert.equal(importDialogOpens,1);
 node('stewardImportInput').value='';

 // Preparation exceptions must leave a visible, safe dialog without stale disclosure.
 ctx.window.SX.sxSceneStewardPromptData=()=>{throw Error('private implementation detail');};
 assert.doesNotThrow(()=>node('setterOpenStewardRoom').onclick());assert.equal(e('').open,true);
 assertCleared();assert.match(e('Status').textContent,/Could not prepare the room/);
 assert.doesNotMatch(e('Status').textContent,/private implementation detail/);
 current=freshData();ctx.window.SX.sxSceneStewardPromptData=()=>current;startRoom();
 assert.equal(e('Start').disabled,true); // successful reopen is usable again after renewed consent

 // A failed re-computation is treated like an unavailable authorization, not an exception.
 ctx.window.SX.sxSceneStewardPromptData=()=>{throw Error('scope unavailable');};
 e('Ask').onclick();await settle();assertCleared();assert.match(e('Status').textContent,/could not be verified/);
 assert.equal(sends,1);
 const html=fs.readFileSync('app/html/03-views.html','utf8');
 assert.match(html,/id="stewardRoomRetract">Clear local conversation and close room</);

 // The room is a view now: open/close go through the shared dialog
 // helper, never showModal/close on the element.
 const roomEl = e('');
 const showModalBefore = roomEl.showModalCalls;
 node('setterOpenStewardRoom').onclick();
 assert.equal(roomEl.open, true);
 assert.equal(roomEl.hidden, false);
 assert.equal(roomEl.hasAttribute('open'), true);
 assert.equal(roomEl.showModalCalls, showModalBefore); // view path, not showModal
 e('Stop').onclick();
 assert.equal(roomEl.open, false);
 assert.equal(roomEl.hidden, true);
 assert.equal(roomEl.hasAttribute('open'), false);

 // No guide anywhere: Start stays disabled and the status names the
 // missing guide; the view still opens (it never silently runs).
 // (The preceding step left sxSceneStewardPromptData throwing; restore it.)
 ctx.window.SX.sxSceneStewardPromptData = () => freshData();
 const savedGuide = ctx.guideText.value;
 ctx.guideText.value = '';
 node('setterOpenStewardRoom').onclick();
 assert.equal(e('Start').disabled, true);
 assert.match(e('Status').textContent, /a guide/);
 assert.equal(e('').open, true);
 ctx.guideText.value = savedGuide;

 // The standalone-view entry opens the room (prefers a queued guide).
 assert.equal(typeof ctx.window.SX.sxOpenStewardRoom, 'function');
 ctx.window.SX.sxOpenStewardRoom();
 assert.equal(e('').open, true);
 assert.equal(e('').hidden, false);

 // The Prepare-a-guide button leaves the Steward view for the Setter.
 assert.equal(typeof node('stewardRoomPrepareGuide').onclick, 'function');
 let setterClicked = false;
 node('openNegotiation').onclick = () => { setterClicked = true; };
 node('stewardRoomPrepareGuide').onclick();
 assert.equal(e('').open, false);
 assert.equal(e('').hidden, true);
 assert.equal(setterClicked, true);

 // Static: the header menu carries the Steward, and the room is a
 // view section (not a dialog).
 const tailHtml = fs.readFileSync('app/html/09-tail.html', 'utf8');
 assert.match(tailHtml, /data-view-target="steward"/);
 assert.match(tailHtml, /Scene Steward/);
 assert.match(html, /<section class="sx-app-view" id="stewardRoom"/);
 assert.doesNotMatch(html, /<dialog id="stewardRoom"/);
 const viewNav = fs.readFileSync('app/js/view-nav.js', 'utf8');
 assert.match(viewNav, /stewardRoom: "steward"/);
 assert.match(viewNav, /sxOpenSteward = goSteward/);
 // view-nav.js is BUILT from app/js/view-nav/*.js chunks (build-bundle.py
 // regenerates it): the feature must live in the source chunks, not only
 // in the built file, or the next build wipes it.
 const viewNavHelpers = fs.readFileSync('app/js/view-nav/01-dialog-helpers.js', 'utf8');
 assert.match(viewNavHelpers, /stewardRoom: "steward"/);
 const viewNavMenu = fs.readFileSync('app/js/view-nav/02-view-menu.js', 'utf8');
 assert.match(viewNavMenu, /sxOpenSteward = goSteward/);
 assert.match(viewNavMenu, /async function goSteward/);
 console.log('PASS: in-app Steward explicit invitation, pass, consent, stop, ephemeral transcript, context-change rejection and preparation recovery');
})().catch(e=>{console.error(e);process.exitCode=1;});
