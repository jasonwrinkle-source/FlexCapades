const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('app/js/modules/10e-setter-ai-byok.js','utf8');
const roomCode = src.slice(src.indexOf('(function initStewardRoom()'),src.indexOf('// Negotiation guide panel init'));
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id,{value:'',checked:false,disabled:false,hidden:false,selectedIndex:-1,children:[],listeners:{},replaceChildren(){this.children=[];},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;},showModal(){this.open=true;},close(){this.open=false;}});
  return nodes.get(id);
}
const requests=[];let paused=0;
const data={nextRev:1,operation:'cross',names:['A','B'],disclosure:'0 private notes',guideText:'guide'};
const ctx={document:{getElementById:node,createElement:()=>({children:[],listeners:{},appendChild(x){this.children.push(x);},addEventListener(k,v){this.listeners[k]=v;}}),createTextNode:s=>s},window:{__sxSceneStewardPromptData:()=>data,__sxBuildSceneStewardPrompt:()=> 'safe system prompt',__sxPauseGuideIfRunning:()=>paused++,__sxStewardEngine:{extractDelimitedGuideBlock:()=>null,getGuideState:()=>({text:'guide'})},confirm:()=>true,alert:()=>{}},guideText:{value:'guide'},negGuideParticipantIds:()=>['a','b'],getActiveProvider:()=> 'openai',modelSelect:{value:'model'},core:{resolveApiKey:async()=> 'test',streamTextGeneration:async p=>{requests.push(p);return {totalText:'A useful question',hitTokenLimit:false};}},AbortController,setTimeout,clearTimeout};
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
 e('Speaker').value='Unknown';e('Turn').value='invalid';e('Send').onclick();assert.equal(e('Transcript').textContent,'');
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
 ctx.window.__sxStewardEngine.extractDelimitedGuideBlock=()=>({delimited:true,revision:1,parsed:{steps:[{}]}});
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
 ctx.window.__sxSceneStewardPromptData=()=>current;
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

 // Preparation exceptions must leave a visible, safe dialog without stale disclosure.
 ctx.window.__sxSceneStewardPromptData=()=>{throw Error('private implementation detail');};
 assert.doesNotThrow(()=>node('setterOpenStewardRoom').onclick());assert.equal(e('').open,true);
 assertCleared();assert.match(e('Status').textContent,/Could not prepare the room/);
 assert.doesNotMatch(e('Status').textContent,/private implementation detail/);
 current=freshData();ctx.window.__sxSceneStewardPromptData=()=>current;startRoom();
 assert.equal(e('Start').disabled,true); // successful reopen is usable again after renewed consent

 // A failed re-computation is treated like an unavailable authorization, not an exception.
 ctx.window.__sxSceneStewardPromptData=()=>{throw Error('scope unavailable');};
 e('Ask').onclick();await settle();assertCleared();assert.match(e('Status').textContent,/could not be verified/);
 assert.equal(sends,1);
 const html=fs.readFileSync('app/html/03-views.html','utf8');
 assert.match(html,/id="stewardRoomRetract">Clear local conversation and close room</);
 console.log('PASS: in-app Steward explicit invitation, pass, consent, stop, ephemeral transcript, context-change rejection and preparation recovery');
})().catch(e=>{console.error(e);process.exitCode=1;});
