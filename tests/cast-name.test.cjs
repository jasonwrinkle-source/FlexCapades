const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('app/js/modules/05b-scribe.js', 'utf8');
const fn = source.match(/        function sxCastNameText\(e\) \{[\s\S]*?\n        \}/)[0];
const wt = { liberal:'The Classical Liberal', democrat:'The Social Democrat', architect:'THE Architect', human:'Alice PrivateSurname', local:'Bob PrivateSurname', imported:'Carla PrivateSurname', collision:'The Classical Liberal', altered:'Daria PrivateSurname', layer:'The Example Platform (2024)', alias:'The Wanderer', default:'Profile 1', blank:' ' };
const sampleProfileFlags = { liberal:true, democrat:true, architect:true, local:true, imported:true, collision:true, altered:true, layer:true };
const Zy = {liberal:'liberal',democrat:'democrat',architect:'architect',local:'local',altered:'altered',layer:'layer'};
const window = {SEXCAPADES_SAMPLE_PROFILES:{
 liberal:{kind:'archetype',name:wt.liberal},
 democrat:{kind:'archetype',name:wt.democrat},
 architect:{kind:'archetype',name:wt.architect},
 local:{kind:'archetype',local:true,name:wt.local},
 altered:{kind:'archetype',name:'The Original'},
 layer:{kind:'sample',stackKey:'platform',name:wt.layer}
}};
const ctx = vm.createContext({wt,sampleProfileFlags,Zy,window,sxFirstWordText:s=>String(s).trim().split(/\s+/)[0]});
vm.runInContext(fn,ctx);
const name = id=>ctx.sxCastNameText(id);
assert.equal(name('liberal'),'Classical Liberal');
assert.equal(name('democrat'),'Social Democrat');
assert.equal(new Set([name('liberal'),name('democrat')]).size,2);
assert.equal(name('architect'),'Architect');
assert.equal(name('human'),'Alice');
assert.equal(name('local'),'Bob');
assert.equal(name('imported'),'Carla');
assert.equal(name('collision'),'Classical');
assert.equal(name('altered'),'Daria');
assert.equal(name('layer'),'Example Platform (2024)');
assert.equal(name('alias'),'Wanderer');
assert.equal(name('default'),'Jason');
assert.equal(name('blank'),'Participant');
console.log('Cast naming: public catalog provenance, local/imported and renamed profile privacy passed');
