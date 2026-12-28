// Two independent copies of the actual room module. Only network, rendering and
// LiveKit are stubbed. Room envelopes still travel through Session.post/handle.
"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {createRequire} = require("node:module");
const {compileFunction} = require("node:vm");
const file = require.resolve("../app/js/modules/10h-sentinel-room.js");
const source = fs.readFileSync(file, "utf8")
  .replace("_sentinelWiringA.create(_scope);", `
    _sentinelWiringA.create(_scope);
    _scope.relay = hooks.relay;
    _scope.voicePost = hooks.voicePost;
    _scope.loadLivekitClient = hooks.client;
  `)
  .replace("_sentinelWiringD.create(_scope);", `
    _sentinelWiringD.create(_scope);
    _scope.status = hooks.status;
    _scope.renderLive = function () {};
  `)
  .replace("module.exports = api;", `
    module.exports = Object.assign(api, {
      toggleVoice: _scope.toggleVoice,
      toggleVoiceMute: _scope.toggleVoiceMute,
      distributeVoiceCapabilities: _scope.distributeVoiceCapabilities,
      holdTalkVoice: _scope.holdTalkVoice,
      releaseTalkVoice: _scope.releaseTalkVoice,
      voiceChannelScope: _scope.voiceChannelScope
    });
  `);
const load = compileFunction(source, ["module", "require", "hooks"], {filename:file});
const now = () => Math.floor(Date.now()/1000);
const tick = () => new Promise(resolve => setTimeout(resolve, 10));
async function until(predicate) {
  for(let n=0;n<200;n++) { if(predicate()) return; await tick(); }
  assert.fail("room did not reach expected state");
}

async function fixture({admitted=true}={}) {
  const wire=[],calls=[],statuses=[],microphones=[],connected=[];
  const f={wire,calls,statuses,microphones,connected};
  const hostSecret="fixture-secret";
  async function relay(env) {
    wire.push(env);
    if(env.kind==="voice") {
      if(f.failDelivery) throw Error("fixture delivery failed");
      if(!f.drop) await (env.to===f.host.me?f.host:f.phone).handle(env);
    }
    return {ok:true};
  }
  async function voicePost(s,b) {
    calls.push(b);
    if(b.action==="issue") {
      assert.equal(s,f.host);
      assert.equal(b.host_secret,hostSecret);
      return {ok:true,capabilities:b.seats.map(({id,kind})=>({
        kind,seat:id,scope:b.scope,capability:"pass-"+id+"-"+calls.length+"-".repeat(32),expires_at:now()+120
      }))};
    }
    if(b.action==="assign_facilitator"||b.action==="assignment_update") {
      assert.equal(s,f.host);
      assert.equal(b.host_secret,hostSecret);
      return {ok:true,updated:b.action==="assignment_update",existing:false};
    }
    assert.equal(b.action,"join_token");
    assert(!b.host_secret);
    return {ok:true,capability_next:"next".repeat(12),livekit_url:"wss://example.invalid",token:"fixture",scope:"whole",voice_room:f.H.voiceRoomName(s.code,"whole")};
  }
  class Room {
    constructor(){this.localParticipant={setMicrophoneEnabled:async value=>microphones.push(value)};}
    async connect(url,token){connected.push(token);}
    disconnect(){}
  }
  function device(role) {
    const mod={exports:{}};
    load(mod,createRequire(file),{relay,voicePost,client:async()=>({Room}),status:(msg,error)=>statuses.push({msg,error})});
    const api=mod.exports;
    api._ui._voiceTransport="livekit";
    const s=api._ui.session=new api.Session(role);
    s.code="K7QX";
    s.voice=api.normalizeVoiceDescriptor({enabled:true,sessionId:"s1",transport:"livekit"});
    s.info={distribution:"everyone",sharing:{maxAudience:"group"},voice:s.voice,skin:"questcapades"};
    return api;
  }
  const H=f.H=device("host"), P=f.P=device("client");
  H._ui.voiceHost={sessionId:"s1",secret:hostSecret};
  const h=f.host=H._ui.session,p=f.phone=P._ui.session;
  h.hostId=p.hostId=h.me;
  h.admitted=true;p.admitted=admitted;
  h.key=p.key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  for(const s of [h,p]){
    s.pair=await H.makeKeyPair();
    s.pub=await H.exportPub(s.pair);
  }
  h.info.hostPub=p.info.hostPub=h.pub;
  h.ratingParticipation=false;
  Object.assign(h.member(h.me),{admitted:true,consoleOnly:true,name:"Console"});
  Object.assign(h.member(p.me),{admitted,pub:p.pub,name:"Phone",veil:true});
  p.member(p.me).admitted=admitted;
  f.request=()=>({action:"request",scope:"whole",sessionId:"s1"});
  return f;
}

test("whole-room audio is independent of rating eligibility",async()=>{
  const {H,host:h,phone:p,wire,calls,microphones}=await fixture();
  const roster=JSON.stringify(h.members);
  assert.equal(await H.distributeVoiceCapabilities(),true);
  assert.equal(h.voiceCapability.scope,"whole");
  assert.equal(p.voiceCapability.scope,"whole");
  assert.equal(calls[0].seats.find(x=>x.id===p.me).name,"a participant");
  assert.equal(JSON.stringify(h.members),roster);
  assert.equal(h.ratingParticipation,false);
  assert.equal(wire.length,1);
  assert.equal(wire[0].to,p.me);
  await assert.rejects(H.open(h.key,wire[0]));
  const msg=await H.open(await H.pairwiseKey(p.pair.privateKey,h.pub),wire[0]);
  assert.equal(msg.capability,p.voiceCapability.capability);
  assert(!JSON.stringify(msg).includes("fixture-secret"));
  await H.toggleVoice();
  assert.equal(H._ui.voiceRoom.muted,true);
  assert(!microphones.includes(true));
  await H.toggleVoiceMute();
  assert.equal(microphones.at(-1),true);
});

test("late admission delivers only after room state and only to the new seat",async()=>{
  const {host:h,phone:p,wire,calls}=await fixture({admitted:false});
  assert(h.admit(p.me));
  await until(()=>wire.some(e=>e.kind==="voice"));
  assert.deepEqual(calls[0].seats.map(x=>x.id),[p.me]);
  const kinds=wire.map(e=>e.kind);
  for(const k of ["admit","info","roster"])assert(kinds.indexOf(k)>=0 && kinds.indexOf(k)<kinds.indexOf("voice"));
  assert.equal(wire.find(e=>e.kind==="voice").to,p.me);
});

for(const mode of ["missing","expired","wrong scope"])test(mode+" pass is replaced privately before join",async()=>{
  const {P,host:h,phone:p,wire,calls,connected,microphones}=await fixture();
  if(mode!=="missing")p.voiceCapability={sessionId:"s1",scope:mode==="expired"?"whole":"group-2",
    expiresAt:mode==="expired"?now()-1:now()+120,capability:"stale".repeat(10)};
  await P.toggleVoice();
  assert.equal(connected.length,1);
  // Facilitator assignment enqueued exactly once per scope,
  // between issue and join, facilitator hearing inherent for every seat.
  assert.deepEqual(calls.map(c=>c.action),["issue","assign_facilitator","join_token"]);
  assert.equal(calls.filter(c=>c.action==="assign_facilitator").length,1);
  assert.equal(calls[1].scope,"whole");
  assert(calls[1].seats.length>0);
  assert(calls[1].seats.every(seat=>seat.consentGranted===true));
  assert.deepEqual(calls[0].seats.map(x=>x.id),[p.me]);
  assert(calls[2].capability.startsWith("pass-"+p.me));
  assert.equal(p.voiceCapability.capability,"next".repeat(12));
  assert.equal(wire[0].to,h.me);
  await assert.rejects(P.open(h.key,wire[0]));
  assert(!microphones.includes(true));
});

test("unadmitted, wrong-scope, wrong-session and duplicate requests",async()=>{
  const {host:h,phone:p,calls,request}=await fixture();
  const env={kind:"voice",from:p.me,to:h.me};
  h.apply({...env,from:"unadmitted"},request());
  h.apply(env,{...request(),scope:"group-2"});
  h.apply(env,{...request(),sessionId:"obsolete"});
  await tick();
  assert.equal(calls.length,0);
  h.apply(env,request());h.apply(env,request());
  await until(()=>calls.length>=2);
  await tick();
  // Duplicate request: one issue + exactly one facilitator enqueue.
  assert.deepEqual(calls.map(c=>c.action),["issue","assign_facilitator"]);
  assert(calls[1].seats.every(seat=>seat.consentGranted===true));
});

test("split excludes unassigned console and reconvene clears scoped passes",async()=>{
  const {H,host:h,phone:p}=await fixture();
  for(let i=0;i<12;i++)Object.assign(h.member("g"+i),{admitted:true,name:"Person"+i});
  const split=H.planBreakoutGroups(h,6);
  h.applyBreakoutState(split);p.applyBreakoutState(split);
  assert.equal(H.voiceScopeFor(h),null);
  assert(!H.voicePlanFor(h).flatMap(b=>b.seats).some(s=>s.id===h.me));
  assert.equal(await H.distributeVoiceCapabilities(p.me),true);
  assert.equal(p.voiceCapability.scope,H.voiceScopeFor(p));
  const back={...split,phase:"reconvene",seq:split.seq+1};
  h.applyBreakoutState(back);p.applyBreakoutState(back);
  assert.equal(p.voiceCapability,null);
  assert.equal(H.voiceScopeFor(h),"whole");
});

test("delivery failure cannot report success",async()=>{
  const f=await fixture();
  f.failDelivery=true;
  assert.equal(await f.H.distributeVoiceCapabilities(f.phone.me),false);
  assert.equal(f.phone.voiceCapability,null);
  assert(f.statuses.some(s=>s.error));
});

test("unanswered requests stop without connecting or enabling the microphone",{timeout:20000},async()=>{
  const f=await fixture();
  f.drop=true;
  await f.P.toggleVoice();
  assert.equal(f.wire.length,3);
  assert.equal(f.connected.length,0);
  assert(!f.microphones.includes(true));
  assert(f.statuses.some(s=>s.error));
});

test("veiling re-relays anonymous attribution, hearing inherent",async()=>{
  const {host:h,phone:p,calls}=await fixture();
  h.member(p.me).veil=false;
  h.apply({kind:"share",from:p.me,to:h.me},
    {share:{audience:"private",scope:"agenda",veiled:true,seq:1,detailFields:[]}});
  await until(()=>calls.some(c=>c.action==="assignment_update"));
  const update=calls.find(c=>c.action==="assignment_update");
  const seat=update.seats.find(x=>x.id===p.me);
  assert.equal(seat.veiled,true);
  assert.equal(seat.name,"a participant");
  assert.equal(seat.consentGranted,true);
});

test("hold-to-talk is the voice floor: press joins+unmutes, release re-mutes",async()=>{
  const {P,phone:p,calls,microphones}=await fixture();
  assert.equal(P.voiceChannelScope(p),"whole");
  const hold={}; P._ui._talkHold=hold;
  assert.equal(await P.holdTalkVoice(hold),true);
  assert.equal(hold.voiceLive,true);
  assert.equal(P._ui.voiceRoom.muted,false);
  assert.deepEqual(microphones,[true]);
  // Facilitator hearing is inherent to group voice, no toggle.
  assert(calls.filter(c=>c.action==="assign_facilitator")
    .every(c=>c.seats.every(seat=>seat.consentGranted===true)));
  P._ui._talkHold=null;
  await P.releaseTalkVoice(hold);
  assert.deepEqual(microphones,[true,false]);
  assert.equal(P._ui.voiceRoom.muted,true);
  // A latched Unmute from before the hold survives release.
  await P.toggleVoiceMute();
  const hold2={}; P._ui._talkHold=hold2;
  assert.equal(await P.holdTalkVoice(hold2),true);
  assert.equal(hold2.wasMuted,false);
  P._ui._talkHold=null;
  await P.releaseTalkVoice(hold2);
  assert.equal(microphones.at(-1),true);
  assert.equal(P._ui.voiceRoom.muted,false);
  // Private help active: room mic never opens from hold-to-talk.
  P._ui.voiceHelp={};
  const hold3={}; P._ui._talkHold=hold3;
  assert.equal(await P.holdTalkVoice(hold3),false);
  assert.equal(hold3.voiceLive,undefined);
  P._ui.voiceHelp=null; P._ui._talkHold=null;
  // Voice not enabled: no channel scope, dictation fallback path.
  const saved=p.voice; p.voice=null;
  assert.equal(P.voiceChannelScope(p),null);
  p.voice=saved;
  const { roomSource } = require("./helpers/family-source.cjs");
  const src = roomSource();
  assert.match(src,/Dictating a comment instead \(fallback\)/);
  assert.match(src,/Speaking \\u2014 release to mute/);
  assert(!src.includes("identifies me as speaking"),
    "short hold-to-talk label; explanation in tooltip");
});

test("Sage bridge is audible on the host device (2026-12-21 live bug)",()=>{
  const { roomSource } = require("./helpers/family-source.cjs");
  const src = roomSource();
  // Host cannot hear its own published track: local monitor unless subscribed.
  assert.match(src,/src\.connect\(b\.audioCtx\.destination\)/);
  assert.match(src,/var monitor = !subscribed && !!b\.audioCtx\.destination;/);
  // Subscribed audio actually plays, not just attaches paused.
  assert.match(src,/el\.autoplay = true; el\.playsInline = true;/);
  assert.match(src,/autoplay policy/);
  // Agent capability rotation kept so Stop/Start rejoins.
  assert.match(src,/ui\.voiceAgentCaps\[scope\] = String\(res\.capability_next\)/);
  // Bridge start joins host voice muted; track enabled/unmuted.
  assert.match(src,/if \(track\) track\.enabled = true;/);
  assert.match(src,/Join own voice muted/);
});
