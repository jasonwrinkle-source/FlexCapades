const {readFileSync}=require('node:fs');
const vm=require('node:vm'); const assert=require('node:assert/strict');
const src=readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
const ctx=vm.createContext({console,window:{SX:{}},
  Ve:{}, Et:'__empty__', vt:{jason:{},shel:{},newp:{},arch:{}}, sampleProfileFlags:{arch:true}, ft:{},
  sxTouchProfile:()=>{}, sxTopicPassesVeil:(t,pid)=>t!=='veiled1'});
vm.runInContext(src,ctx);
const now=Date.parse('2026-12-13T12:00:00Z');
// Record rich entry; same-day merge; partner fields never stored
assert.equal(ctx.sxRecordConversationHistory('shel',{topic:'t0001',poles:['left'],reasons:['r1'],source:'paste-back',at:'2026-12-13T10:00:00Z',partner:'Jason'}),true);
ctx.sxRecordConversationHistory('shel',{topic:'t0001',poles:['right'],reasons:['r2'],source:'paste-back',at:'2026-12-13T11:00:00Z'});
ctx.sxRecordConversationHistory('jason',{topic:'t0001',poles:['left'],source:'paste-back',at:'2026-12-13T10:00:00Z'});
let rec=ctx.window.__sxConversationHistory.shel;
assert.equal(rec.entries.length,1); assert.deepEqual([...rec.entries[0].poles],['left','right']);
assert.deepEqual([...rec.entries[0].reasons],['r1','r2']); assert.equal(rec.entries[0].partner,undefined);
assert.equal(rec.fatigue.t0001.n,1);
// Archetype/sample and group hold no history
assert.equal(ctx.sxRecordConversationHistory('arch',{topic:'t0002'}),false);
// New person starts clean; soft only (skeleton not suppressed)
assert.equal(ctx.sxHistoryHasEntry('newp','t0001'),false);
const soft=ctx.sxHistoryDemotion(['jason','newp'],'t0001',now);
const hard=ctx.sxHistoryDemotion(['jason','shel'],'t0001',now);
assert.ok(soft>0.9&&soft<1,'soft pace only: '+soft);
assert.ok(hard<0.8&&hard>0,'hard demotion, never exclusion: '+hard);
// ~6-month fade decays weight, entry remains
const later=now+180*86400000;
assert.ok(ctx.sxFatigueWeight('shel','t0001',later)<ctx.sxFatigueWeight('shel','t0001',now)*0.3);
assert.equal(ctx.sxHistoryHasEntry('shel','t0001'),true);
// Backup carries history; Share strips entries, fatigue only, Veil-filtered
ctx.sxRecordConversationHistory('shel',{topic:'veiled1',source:'manual',at:'2026-12-13T10:00:00Z'});
let backup=ctx.sxHistoryAttach({},'shel',{mode:'backup'});
assert.equal(backup.conversationHistory.entries.length,2);
let share=ctx.sxHistoryAttach({conversationHistory:{entries:[{topic:'x'}]}},'shel',{mode:'share'});
assert.equal(share.conversationHistory,undefined);
assert.ok(share.conversationFatigue.topics.t0001);
assert.equal(share.conversationFatigue.topics.veiled1,undefined);
// Export-after-import: shared fatigue import cannot re-export history
ctx.vt.imported={};
assert.equal(ctx.sxHistoryRestore('imported',{conversationFatigue:share.conversationFatigue},false),true);
let reShare=ctx.sxHistoryAttach({},'imported',{mode:'share'});
assert.equal(reShare.conversationHistory,undefined);
let reBackup=ctx.sxHistoryAttach({},'imported',{mode:'backup'});
assert.equal(reBackup.conversationHistory.entries.length,0);
// Backup restore brings history back; reveal/sample receive neither
ctx.vt.restored={};
assert.equal(ctx.sxHistoryRestore('restored',backup,false),true);
assert.equal(ctx.window.__sxConversationHistory.restored.entries.length,2);
ctx.vt.rev={};
assert.equal(ctx.sxHistoryRestore('rev',backup,true),false);
assert.equal(ctx.window.__sxConversationHistory.rev,undefined);
assert.equal(ctx.sxHistoryRestore('arch',backup,false),false);
// Normalize strips partner naming from incoming records
const norm=ctx.sxNormalizeConversationHistory({entries:[{topic:'t9',poles:['a'],reasons:[],source:'manual',at:'2026-01-01T00:00:00Z',with:'Shel',partnerName:'Shel'}]});
assert.equal(JSON.stringify(norm).includes('Shel'),false);
// Encounter plan: demotion reorders selection, explicit selection wins, never exclusion
const planSrc=(readFileSync('app/js/modules/05b2a-scribe-pole-encounter-text.js','utf8')+readFileSync('app/js/modules/05b2b-scribe-composers-match-data.js','utf8')+readFileSync('app/js/modules/05b2c-scribe-research-finishers.js','utf8'));
const pctx=vm.createContext({console,window:{SX:{}},sxHistoryDemotion:ctx.sxHistoryDemotion,
  sxAliasProfileOneText:x=>x,sxCastNameText:x=>x,tt:{},sxNoteShared:{}});
vm.runInContext(planSrc,pctx);
const item=(id,score)=>({id,label:id,score});
const raw={established:[item('t0001',90),item('t0002',80),item('t0003',70)],curious:[]};
// capacity 1 (180 words): hard-demoted t0001 yields to t0002 for same people
let p=pctx.sxEncounterPlan(['jason','shel'],'cross',{match:raw,length:180,unit:'words',historyNow:now});
assert.deepEqual(Array.from(p.established,x=>x.id),['t0002']);
// new person: soft only, skeleton topic t0001 still selected
p=pctx.sxEncounterPlan(['jason','newp'],'cross',{match:raw,length:180,unit:'words',historyNow:now});
assert.deepEqual(Array.from(p.established,x=>x.id),['t0001']);
// explicit selection always wins even hard-demoted
p=pctx.sxEncounterPlan(['jason','shel'],'cross',{match:raw,length:180,unit:'words',selectedIds:['t0001'],historyNow:now});
assert.ok(Array.from(p.established,x=>x.id).includes('t0001'));
// never exclusion: with room for all, demoted topic remains
p=pctx.sxEncounterPlan(['jason','shel'],'cross',{match:raw,length:5000,unit:'words',historyNow:now});
assert.equal(p.established.length,3);
// Serializer/export labels wired
const ser=(readFileSync('app/js/modules/05ca-share-qr-codec.js','utf8') + readFileSync('app/js/modules/05cb0-profile-serialize.js','utf8') + readFileSync('app/js/modules/05cb-share-export-card.js','utf8'));
assert.match(ser,/sxHistoryAttach\(out, e/); assert.match(ser,/delete r\.conversationFatigue/);
const html=readFileSync('app/html/05-export.html','utf8');
assert.match(html,/Backup \(includes conversation history\)/);
assert.match(html,/Share profile \(history removed\)/);
console.log('Conversation history: per-person entries, soft/hard demotion, decay, backup/share, export-after-import, plan selection passed.');
