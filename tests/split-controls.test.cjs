"use strict"; const assert=require("node:assert"); const fs=require("node:fs");
const { roomSource } = require("./helpers/family-source.cjs");
const room=require("../app/js/modules/10h-sentinel-room.js");
function host(n){const s=new room.Session("host");s.hostId=s.me;s.info={distribution:"everyone",sharing:{maxAudience:"group"},skin:"questcapades"};
s.agenda=room.normalizeAgenda({topicIds:["t1"],topics:[{id:"t1",label:"One"}]});s.questions=room.agendaQuestions(s.agenda);
const self=s.member(s.me);self.admitted=true;self.share=room.normalizeShareConsent({audience:"group",scope:"agenda",seq:1},s.info);
for(let i=1;i<n;i++){const m=s.member("g"+i);m.admitted=true;m.share=room.normalizeShareConsent({audience:"group",scope:"agenda",seq:1,detailFields:["ageLocation"]},s.info);}return s;}
const h=host(13);
// viewpoint scores: g1..g12 spread -90..90
for(let i=1;i<=12;i++)h.members["g"+i].ratings={t1:{advocacy:{self:-90+(i-1)*16}}};
let same=room.planBreakoutGroups(h,5,{primary:"viewpoint",mix:"same"});
assert.strictEqual(same.splitPrimary,"viewpoint");assert.strictEqual(same.viewpointMix,"same");
assert.ok(same.groups[0].memberIds.includes("g1")&&!same.groups[0].memberIds.includes("g12"),"same clusters extremes apart");
let comp=room.planBreakoutGroups(h,5,{primary:"viewpoint",mix:"complementary"});
assert.ok(comp.groups.some(g=>g.memberIds.includes("g1")&&g.memberIds.includes("g12")),"complementary pairs extremes");
let mixed=room.planBreakoutGroups(h,5,{primary:"viewpoint",mix:"mixed"});
assert.strictEqual(new Set(mixed.groups.flatMap(g=>g.memberIds)).size,13);
// age primary contiguous bands from shared age only
for(let i=1;i<=6;i++)h.members["g"+i].details={ageLocation:String(10+i)};
for(let i=7;i<=12;i++)h.members["g"+i].details={ageLocation:String(60+i)};
let age=room.planBreakoutGroups(h,5,{primary:"age"});
assert.strictEqual(age.splitPrimary,"age");
assert.ok(age.groups[0].memberIds.includes("g1")&&!age.groups[0].memberIds.includes("g12"));
// size clamp + UI controls present
assert.strictEqual(room.planBreakoutGroups(h,99,{}).size,20);
const src=roomSource();
for(const k of ["data-room-split-primary","data-room-split-mix","data-room-split-size","Age / cognitive","Complementary","Same viewpoint"])assert.ok(src.includes(k),k);
console.log("split-controls ok");
