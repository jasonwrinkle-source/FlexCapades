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
 console.log('PASS: in-app Steward explicit invitation, pass, consent, stop and ephemeral transcript');
})().catch(e=>{console.error(e);process.exitCode=1;});
