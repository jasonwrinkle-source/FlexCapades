const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const rr=require('../app/js/modules/10h61-recent-rooms.js');
const NOW=Date.parse('2026-12-27T17:00:00Z');
test('recent rooms: dedupe, newest first, 7-day expiry, people preserved',()=>{
 let list=rr.recordRoom([],{code:'abc',role:'host',phrase:'k',origin:'https://flex.capades.io',path:'/app'},NOW-1000);
 list=rr.recordRoom(list,{code:'XYZ',role:'client',rawKey:'r'},NOW);
 list=rr.recordRoom(list,{code:'ABC',role:'host',phrase:'k2',people:[{profileUuid:'u1',name:'Shel'}]},NOW+1000);
 assert.equal(list.length,2);assert.equal(list[0].code,'ABC');
 assert.equal(list[0].people[0].name,'Shel');assert.equal(list[0].origin,'https://flex.capades.io');
 const old=rr.normalizeRooms([{code:'OLD',phrase:'k',ts:NOW-8*24*3600*1000}],NOW);
 assert.equal(old.length,0);
 assert.equal(rr.recordRoom([],{code:'NOKEY'},NOW).length,0);
});
test('recent profiles: explicitly shared only, group members only if shared',()=>{
 const members={
  me:{admitted:true,profileUuid:'me',name:'Jason',share:{audience:'group'}},
  a:{admitted:true,profileUuid:'u1',name:'Shel',share:{audience:'group'}},
  b:{admitted:true,profileUuid:'u2',name:'HostOnly',share:{audience:'host'}},
  c:{admitted:true,profileUuid:'u3',name:'Private',share:{audience:'private'}},
  d:{admitted:true,name:'Guest',share:{audience:'group'}},
  e:{admitted:true,profileUuid:'u4',name:'Veiled',veil:true,share:{audience:'group'}},
  f:{admitted:false,profileUuid:'u5',name:'Waiting',share:{audience:'group'}}};
 assert.deepEqual(rr.sharedPeople(members,'me','client').map(p=>p.name),['Shel']);
 assert.deepEqual(rr.sharedPeople(members,'me','host').map(p=>p.name),['Shel','HostOnly']);
 const profs=rr.recordProfiles([],rr.sharedPeople(members,'me','host'),'ABC',NOW);
 assert.equal(profs.length,2);assert.equal(profs[0].roomCode,'ABC');
});
test('chooser wired into Session no-room area; hooks present',()=>{
 const src=fs.readFileSync('app/js/modules/10h61-recent-rooms.js','utf8');
 assert.ok(src.includes('data-recent-rooms'));assert.ok(src.includes('Recent profiles'));
 assert.ok(src.includes('Only profiles shared into a room with you'));
 assert.ok(fs.readFileSync('app/js/modules/10h46a-sentinel-own-profile.js','utf8').includes('sxRecentRoomsRecord'));
 assert.ok(fs.readFileSync('app/js/modules/10h20-sentinel-members-render.js','utf8').includes('sxRecentRoomsMembers'));
 assert.equal([...fs.readFileSync('app/data/build-bundle.py','utf8').matchAll(/10h61-recent-rooms/g)].length,2);
});
