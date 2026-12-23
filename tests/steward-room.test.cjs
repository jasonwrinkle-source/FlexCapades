require("./helpers/ensure-bundles.cjs"); // generated bundles: build once if absent
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('app/js/modules/10e1-steward-room.js','utf8');
const roomCode = src.slice(src.indexOf('(function initStewardRoom()'),src.lastIndexOf('})();') + 5);
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) {
    const el = {value:'',checked:false,disabled:false,hidden:false,selectedIndex:-1,children:[],listeners:{},attrs:{},showModalCalls:0,replaceChildren(){this.children=[];},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},hasAttribute(k){return k in this.attrs;},click(){if(typeof this.onclick==='function')this.onclick();}};
    // #stewardRoom is a card inside Sentinel (merged
    // 2026-12-12), NOT a <dialog> or view, so it must NOT expose
    // showModal()/close() in the mock either.
    if (id !== 'stewardRoom') {
      el.showModal = function(){this.open=true;this.showModalCalls++;};
      el.close = function(){this.open=false;};
    }
    nodes.set(id, el);
  }
  return nodes.get(id);
}
const requests=[];let paused=0, importDialogOpens=0;
let participantIds=['a','b'];
const data={nextRev:1,operation:'cross',names:['A','B'],disclosure:'0 private notes',guideText:'guide'};
const sxDialogMock={open:d=>{d.hidden=false;d.setAttribute('open','');d.open=true;},close:d=>{d.removeAttribute('open');d.hidden=true;d.open=false;},openById:id=>sxDialogMock.open(node(id)),closeById:id=>sxDialogMock.close(node(id))};
const ctx={document:{getElementById:node,createElement:()=>({children:[],listeners:{},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;}}),createTextNode:s=>s},window:{SX:{sxSceneStewardPromptData:()=>data,sxBuildSceneStewardPrompt:()=> 'safe system prompt',sxPauseGuideIfRunning:()=>paused++,sxDialog:sxDialogMock,sxStewardEngine:{extractDelimitedGuideBlock:()=>null,getGuideState:()=>({text:'guide'}),openImportDialog:()=>{importDialogOpens++;}}},confirm:()=>true,alert:()=>{}},guideText:{value:'guide'},negGuideParticipantIds:()=>participantIds,getActiveProvider:()=> 'openai',modelSelect:{value:'model'},core:{resolveApiKey:async()=> 'test',streamTextGeneration:async p=>{requests.push(p);return {totalText:'A useful question',hitTokenLimit:false};}},AbortController,setTimeout,clearTimeout};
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
 // collapses the room disclosure inside Sentinel via closeRoomView()
 // and hands the proposal to Sentinel import.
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
 assert.equal(node('safetyDialog').hasAttribute('open'),true);
 assert.equal(node('stewardRoomSectionDisclosure').open,false);
 assert.equal(node('stewardImportInput').value,'<<<SENTINEL_CHANGELOG_END>>>');
 assert.equal(importDialogOpens,1);
 node('stewardImportInput').value='';

 // Preparation exceptions must leave a visible, safe dialog without stale disclosure.
 ctx.window.SX.sxSceneStewardPromptData=()=>{throw Error('private implementation detail');};
 assert.doesNotThrow(()=>node('setterOpenStewardRoom').onclick());assert.equal(node('safetyDialog').hasAttribute('open'),true);assert.equal(node('stewardRoomSectionDisclosure').open,true);
 assertCleared();assert.match(e('Status').textContent,/Could not prepare the room/);
 assert.doesNotMatch(e('Status').textContent,/private implementation detail/);
 current=freshData();ctx.window.SX.sxSceneStewardPromptData=()=>current;startRoom();
 assert.equal(e('Start').disabled,true); // successful reopen is usable again after renewed consent

 // A failed re-computation is treated like an unavailable authorization, not an exception.
 ctx.window.SX.sxSceneStewardPromptData=()=>{throw Error('scope unavailable');};
 e('Ask').onclick();await settle();assertCleared();assert.match(e('Status').textContent,/could not be verified/);
 assert.equal(sends,1);
 const html=fs.readFileSync('app/html/03-views.html','utf8');
 assert.match(html,/id="stewardRoomRetract"[^>]*>Clear local conversation and close room</);

 // The room merged into Sentinel: opening lands in Sentinel with
 // the room disclosure open; Stop collapses the room and stays.
 const roomEl = e('');
 const showModalBefore = roomEl.showModalCalls;
 node('setterOpenStewardRoom').onclick();
 assert.equal(node('safetyDialog').hasAttribute('open'), true);
 assert.equal(node('stewardRoomSectionDisclosure').open, true);
 assert.equal(roomEl.showModalCalls, showModalBefore);
 e('Stop').onclick();
 assert.equal(node('stewardRoomSectionDisclosure').open, false);
 assert.equal(node('safetyDialog').hasAttribute('open'), true);

 // No guide anywhere: Start stays disabled and the status names the
 // missing guide; the view still opens (it never silently runs).
 // (The preceding step left sxSceneStewardPromptData throwing; restore it.)
 ctx.window.SX.sxSceneStewardPromptData = () => freshData();
 const savedGuide = ctx.guideText.value;
 ctx.guideText.value = '';
 node('setterOpenStewardRoom').onclick();
 assert.equal(e('Start').disabled, true);
 assert.match(e('Status').textContent, /a guide/);
 assert.equal(node('safetyDialog').hasAttribute('open'), true);
 ctx.guideText.value = savedGuide;

 // The room entry opens Sentinel + room (prefers a queued guide).
 assert.equal(typeof ctx.window.SX.sxOpenStewardRoom, 'function');
 ctx.window.SX.sxOpenStewardRoom();
 assert.equal(node('safetyDialog').hasAttribute('open'), true);
 assert.equal(node('stewardRoomSectionDisclosure').open, true);

 // Prepare-a-guide / Open-plan buttons removed (flow bar + auto-agenda).
 assert.equal(node('stewardRoomPrepareGuide').onclick, undefined);
 assert.equal(node('stewardRoomOpenDeviceRoom').onclick, undefined);

 // A single participant is enough for the Steward room: it opens,
 // Start enables, and one voice can contribute and Ask.
 participantIds = ['a'];
 current = {...freshData(), names:['A']};
 ctx.window.SX.sxSceneStewardPromptData = () => current;
 let soloCalls = 0;
 ctx.core.streamTextGeneration = async () => { soloCalls++; return {totalText:'A useful question', hitTokenLimit:false}; };
 node('setterOpenStewardRoom').onclick();
 assert.equal(e('Start').disabled, false);
 assert.equal(node('safetyDialog').hasAttribute('open'), true);
 e('Consent').checked = true;
 e('Start').onclick();
 assert.equal(e('Active').hidden, false);
 e('Speaker').value = 'A'; e('Turn').value = 'A solo question'; e('Send').onclick();
 e('Ask').onclick(); await settle();
 assert.equal(soloCalls, 1);
 e('Stop').onclick();
 participantIds = ['a','b'];
 current = freshData();
 ctx.window.SX.sxSceneStewardPromptData = () => current;

 // Static: Steward merged into Sentinel (2026-12-12) — no Steward
 // menu item; the room is a card inside the Sentinel view.
 const tailHtml = fs.readFileSync('app/html/09-tail.html', 'utf8');
 assert.doesNotMatch(tailHtml, /data-view-target="steward"/);
 assert.match(tailHtml, /data-view-target="safety"/);
 // The view selector lists Scribe as "Scribe" (label only — the
 // view id, functions, and files are still "scribe").
 assert.match(tailHtml, /data-tooltip-name="Scribe"/);
 assert.match(tailHtml, />Scribe<\/strong>/); // W1B-3: view menu items carry name in <strong> + subtitle <small>
 assert.doesNotMatch(tailHtml, /data-tooltip-name="Scene Scribe"/);
 assert.match(html, /<section aria-labelledby="stewardRoomTitle" class="safety-card" id="stewardRoom">/);
 assert.doesNotMatch(html, /<dialog id="stewardRoom"/);
 assert.ok(html.indexOf('id="safetyDialog"') < html.indexOf('id="stewardRoom"') && html.indexOf('id="stewardRoom"') < html.indexOf('id="sceneScoutDialog"'), 'room card lives inside Sentinel');
 assert.match(html, /id="gwSetupDisclosure"/);
 assert.match(html, /id="stewardLiveDisclosure"/);
 const viewNav = fs.readFileSync('app/js/view-nav.js', 'utf8');
 assert.doesNotMatch(viewNav, /stewardRoom: "steward"/);
 assert.match(viewNav, /sxOpenSteward = goSteward/);
 // view-nav.js is BUILT from app/js/view-nav/*.js chunks (build-bundle.py
 // regenerates it): the feature must live in the source chunks, not only
 // in the built file, or the next build wipes it.
 const viewNavHelpers = fs.readFileSync('app/js/view-nav/01-dialog-helpers.js', 'utf8');
 assert.doesNotMatch(viewNavHelpers, /stewardRoom: "steward"/);
 const viewNavMenu = fs.readFileSync('app/js/view-nav/02-view-menu.js', 'utf8');
 assert.match(viewNavMenu, /sxOpenSteward = goSteward/);
 assert.match(viewNavMenu, /async function goSteward/);
 // One profile is enough for all scene views — Setter,
 // Scribe, and Sentinel — with no special case by count; zero
 // profiles is enough too (reworked 2026-12-07: the views talk about
 // the map itself, with no per-view profile-count gate at all). The
 // current-view label for Scribe is "Scribe".
 assert.doesNotMatch(viewNavMenu, /Requires at least 1 profile/);
 assert.doesNotMatch(viewNavMenu, /getMultiSelectCount/);
 assert.match(viewNavMenu, /no per-view profile-count gates/);
 assert.doesNotMatch(viewNavMenu, /Requires 2 or more profiles/);
 assert.match(viewNavMenu, /return "Scribe"/);
 // The Setter stores a scene guide and builds negotiation data for a
 // single profile; the Steward room export allows one participant.
 // The Setter's AI guide buttons also accept one profile.
 const setterSrc = (fs.readFileSync('app/js/modules/05da-setter-plan.js', 'utf8') + fs.readFileSync('app/js/modules/05db-operation-stance.js', 'utf8') + fs.readFileSync('app/js/modules/05dc-zero-profile-setter.js', 'utf8') + fs.readFileSync('app/js/modules/05dd-steward-prompt.js', 'utf8'));
 assert.match(setterSrc, /data = ids\.length >= 1 \? sxSceneNegotiationData\(ids\) : null/);
 assert.match(setterSrc, /return ids\.length >= 1 && sxStoreSceneGuide\(ids\), ids;/);
 assert.match(setterSrc, /d\.castIds\.length < 1\) return "";/);
 const byokSrc = ((fs.readFileSync('app/js/modules/10e0a-neg-guide-generate.js', 'utf8') + fs.readFileSync('app/js/modules/10e0b-neg-guide-esign-forms.js', 'utf8')) + fs.readFileSync('app/js/modules/10e-setter-ai-byok.js', 'utf8'));
 // A personal Setter still requires at least one profile; a talk about
 // the map legitimately has none (its prompt is the stored outline),
 // so the guard carries a map-talk carve-out (2026-12-11 voices /
 // participants separation: archetype voices are not missing people).
 assert.match(byokSrc, /if \(!prompt \|\| \(!isMapTalkGenerate && \(!ids \|\| ids\.length < 1\)\)\) \{/);
 assert.match(byokSrc, /var isMapTalkGenerate = typeof window\.SX\.sxZeroProfileActive === "function" && window\.SX\.sxZeroProfileActive\(\);/);
 assert.match(byokSrc, /Please select at least one profile in Setter first/);
 assert.doesNotMatch(byokSrc, /at least two profiles in Setter/);
 assert.doesNotMatch(byokSrc, /ids\.length < 2/);
 // The Setter dialog itself opens for one profile: its participant
 // resolution, early return, checklist save, chip visibility, and
 // settings save all accept one.
 const exportDlgSrc = (fs.readFileSync('app/js/modules/06d1a-export-dialog-opener.js', 'utf8') + fs.readFileSync('app/js/modules/06d1b-export-pasteback-viewer-crop.js', 'utf8'));
 assert.match(exportDlgSrc, /if \(e\.length >= 1\) return e;/);
 assert.match(exportDlgSrc, /if \(n\.length >= 1\) return n;/);
 assert.match(exportDlgSrc, /sxScoringProfileIds\(\)/, "active-profile fallback: deselected active profile still opens Setter");
 assert.match(exportDlgSrc, /if \(t\.length < 1\) return void sxShowStatusToast\(/, "no participants is a visible message, never a silent refusal");
 assert.match(exportDlgSrc, /if \(curIds\.length < 1\) return;/);
 const sheetSrc = (fs.readFileSync('app/js/modules/06da-profile-sheet-menus-records.js', 'utf8') + fs.readFileSync('app/js/modules/06db-profile-sheet-legacy-tabs.js', 'utf8'));
 // #openNegotiation stays hidden on the hypermap toolbar (owner-ordered button removal); Setter opens via the View menu.
 assert.match(sheetSrc, /b && \(b\.hidden = !0\);/);
 const compatSrc = (fs.readFileSync('app/js/modules/05-compat-a-scribe-dialog.js', 'utf8') + fs.readFileSync('app/js/modules/05-compat-b-export-share.js', 'utf8'));
 assert.match(compatSrc, /const ids = String\(e\.byId\("negotiationDialog"\)\?\.dataset\.participants \|\| ""\)\.split\(","\)\.filter\(Boolean\);\n            if \(ids\.length < 1\) return;/);
 console.log('PASS: in-app Steward explicit invitation, pass, consent, stop, ephemeral transcript, context-change rejection and preparation recovery');
})().catch(e=>{console.error(e);process.exitCode=1;});
