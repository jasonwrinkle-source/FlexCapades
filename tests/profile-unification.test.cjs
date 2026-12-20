"use strict";
const assert=require("node:assert");
const room=require("../app/js/modules/10h-sentinel-room.js");
const uuid="123e4567-e89b-12d3-a456-426614174000";
const loaded=[{entryId:"listed-"+uuid,name:"Shel",profileUuid:uuid,profileLocalId:"p2",source:"existing",sharingScope:"private",localOnly:true}];
// Exact profile ID alone no longer binds: a shared copy carries
// the ID. Enrolled device presenting it unifies (2026-12-19).
let m=room.matchPreregistration(loaded,{profileUuid:uuid,name:"Shel"});
assert.strictEqual(m.status,"match-unconfirmed");
m=room.matchPreregistration(loaded,{profileUuid:uuid,name:"Shel",authority:"enrolled"});
assert.strictEqual(m.status,"bound"); assert.strictEqual(m.entry.name,"Shel");
// Name resemblance with different ID never binds silently.
m=room.matchPreregistration(loaded,{profileUuid:"123e4567-e89b-12d3-a456-426614174001",name:"Shel"});
assert.strictEqual(m.status,"mismatch");
// No ID, no claim: not bound.
m=room.matchPreregistration(loaded,{name:"Shel"});
assert.notStrictEqual(m.status,"bound");
// Prompt: absent loaded profile unnamed; live bound = one unified person.
assert.strictEqual(room.preregisteredRosterText(loaded,{}),"");
const text=room.preregisteredRosterText(loaded,{seat1:{name:"Shel",admitted:true,prereg:{status:"bound",entryId:"listed-"+uuid}}});
assert.match(text,/unified under one identifier; address this person once/);
assert.strictEqual((text.match(/Shel/g)||[]).length,2); // name + live-as, one entry
console.log("profile-unification ok");
