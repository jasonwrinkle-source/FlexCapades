const test=require("node:test");
const assert=require("node:assert/strict");
const r=require("../app/js/modules/10h-sentinel-room.js");
const uuid=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const store={};
global.window={localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},SX:{}};
function host(n=5, opts={}) {
    for (const key of Object.keys(store)) delete store[key];
    if(n>5) store.sxLargeGroupEntitlement=JSON.stringify({cap:n,verified:true,tier:"large"});
    const h=new r.Session("host");
    h.code="TEST"; h.hostId=h.me; h.ratingParticipation=false;
    h.info={approval:opts.approval !== false,distribution:"everyone",skin:"questcapades"};
    h.posts=[]; h.post=async(kind,msg,to)=>{h.posts.push({kind,msg,to});return {ok:true};};
    Object.assign(h.member(h.me),{name:"Host",admitted:true,consoleOnly:true});
    r.savePreregistered([{name:"Member",profileUuid:uuid(1),roomCode:h.code,rosterKey:"pack"}]);
    return h;
}
function join(h,id,n,fp="device-"+id,extra={}) {
    h.apply({kind:"join",from:id},{name:"Member "+n,profileUuid:uuid(n),_deviceFp:fp,...extra});
    return h.members[id];
}
test("guest interpolation",()=>{
    assert.deepEqual([5,12,25,40,99,100,250].map(r.guestLimit),[2,3,5,8,19,20,20]);
});
for(const [cap,limit] of [[5,2],[25,5],[100,20]]) test("bounded guests inside cap "+cap,async()=>{
    const h=host(cap);
    if(cap===25) window.SX.SX_ROSTER_FREEMIUM={config:{windowCapIndividuals:25},hasWindow:()=>true};
    for(let i=0;i<limit;i++) {
        const m=join(h,"g"+i,i+2);
        assert.equal(m.admitted,false);
        assert.equal(h.admit(m.id),true);
    }
    const m=join(h,"visitor",99,"signed",{preregEntryId:r.loadPreregistered()[0].entryId});
    assert.equal(m.waitingReason,"guest-limit");
    assert.equal(h.admit(m.id),false);
    await h.broadcastRoster();
    assert.ok(!h.posts.some(p=>p.kind==="admit" && p.to===m.id));
    assert.ok(!h.posts.filter(p=>p.kind==="roster"&&!p.to).some(p=>p.msg.members.some(x=>x.id===m.id)));
    assert.equal(r.roomCapState(h).count,limit+2); // staged + guests + host
    assert.equal(r.roomCapState(h).guestCount,limit);
    assert.equal(r.loadPreregistered().length,1);
    assert.equal(r.inviteRosterMember(h,m.id),true);
    assert.equal(h.admit(m.id),true);
    assert.equal(r.roomCapState(h).guestCount,limit);
    delete window.SX.SX_ROSTER_FREEMIUM;
});
test("enrolled devices share one seat, last rating moves it, snapshots do not",async()=>{
    const h=host(),a=join(h,"phone",1);
    assert.equal(a.admitted,false);
    assert.ok(h.admit(a.id));
    const b=join(h,"tablet",1);
    assert.equal(b.admitted,false);
    assert.ok(h.admit(b.id));
    await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(r.roomCapState(h).count,2); // member + host
    assert.equal(r.buildParticipantsSnapshot(h).seats.filter(x=>!x.console_only).length,1);
    const msg={skin:h.info.skin,profileUuid:uuid(1),ratingClaim:true,seq:1,entries:[{topicId:"q",rating:1,ts:1}]};
    h.apply({kind:"profile-sync",from:b.id},msg);
    assert.equal(r.ratingSurface(h,a.id),b.id);
    assert.match(r.surfaceNotice({...h,me:a.id}),/Rating moved to device ablet/);
    h.apply({kind:"profile-sync",from:a.id},{...msg,ratingClaim:false});
    assert.equal(r.ratingSurface(h,a.id),b.id);
    h.apply({kind:"profile-sync",from:a.id},{...msg,seq:2,entries:[{...msg.entries[0],ts:2}]});
    assert.equal(r.ratingSurface(h,b.id),a.id);
    const unknown=join(h,"stranger",1,null);
    assert.equal(h.admit(unknown.id),false);
    assert.equal(r.claimSurface(h,unknown.id,uuid(1)),false);
    h.apply({kind:"bye",from:a.id},{});
    assert.equal(r.ratingSurface(h,b.id),b.id);
});
test("pack catch-up is scoped, fresh, enrolled and specific to the active map and member",()=>{
    const h=host(),m=join(h,"phone",1);
    h.agenda={topicIds:["ok","secret","veiled"]};
    const rows=[1,2].map(n=>({name:"M"+n,profileUuid:uuid(n),rosterKey:"pack",payload:{ratings:{prior:3}}}));
    const absent=structuredClone(rows[1]);
    window.SX.SX_LOCAL_SAMPLES={list:()=>rows,save:(skin,row)=>{assert.equal(skin,h.info.skin);rows[0]=row;return true;}};
    const msg={at:100,profileUuid:uuid(1),skin:h.info.skin,share:{audience:"host",scope:"agenda",detailFields:["about"],seq:1},
        details:{about:"shared",contact:{email:"hidden"}},entries:[
            {topicId:"ok",rating:{a:4},ts:50},{topicId:"secret",rating:{private:true},ts:51},
            {topicId:"veiled",rating:{a:{veiled:true}},ts:52},{topicId:"outside",rating:5,ts:55}]};
    const apply=patch=>r.applyPackUpdate(h,m.id,{...msg,...patch});
    assert.equal(apply({}),false);
    assert.ok(h.admit(m.id));
    for(const patch of [{skin:"other"},{profileUuid:uuid(2)},{share:{audience:"private"}},{share:{audience:"group",veiled:true}}])
        assert.equal(apply(patch),false);
    assert.ok(apply({}));
    assert.deepEqual(rows[0].payload,{ratings:{prior:3,ok:{a:4}},aboutMe:"shared"});
    assert.equal(apply({at:90,entries:[{topicId:"ok",rating:2,ts:49}]}),false);
    assert.ok(apply({at:110,entries:[{topicId:"ok",rating:null,ts:51}]}));
    assert.deepEqual(rows[0].payload.ratings,{prior:3});
    assert.deepEqual(rows[1],absent);
    delete window.SX.SX_LOCAL_SAMPLES;
});
test("real pairwise sync keeps the private rating away from the console host",async()=>{
    const h=host(),a=new r.Session("client"),b=new r.Session("client");
    const all=[h,a,b], uuid1=uuid(1);
    const packets=[];
    window.location={href:"https://example.invalid/"};
    const oldFetch=global.fetch;
    global.fetch=async(_,req)=>{
        packets.push(JSON.parse(req.body));
        return {status:200,json:async()=>({ok:true})};
    };
    try {
        for(const s of all) {
            s.code=h.code; s.hostId=h.me; s.admitted=true;
            s.pair=await r.makeKeyPair();s.pub=await r.exportPub(s.pair);
            s.profileUuid=s===h?null:uuid1;
            s.info={skin:"questcapades",hostPub:h.pub};
        }
        for(const s of all) for(const peer of all)
            Object.assign(s.member(peer.me),{consoleOnly:peer===h,pub:peer.pub,
                profileUuid:peer.profileUuid,authority:"enrolled",admitted:true});
        const to=Object.keys(h.members).find(k=>k!==h.me);
        const other=to===a.me?b:a, observer=other===b?a:b;
        r.broadcastSyncEntry(other,uuid1,"private-topic",{a:7},{ts:100,prevTs:0,device:"test"});
        for(let i=0;i<50 && packets.length<2;i++) await new Promise(resolve=>setTimeout(resolve,5));
        assert.equal(packets.length,2);
        const control=packets.find(p=>p.to===h.me),data=packets.find(p=>p.to===observer.me);
        const body=await r.open(await r.pairwiseKey(h.pair.privateKey,other.pub),control);
        assert.equal(body.ratingClaim,true);
        assert.doesNotMatch(JSON.stringify(body),/private-topic|entries/);
        await h.handle(control);
        assert.equal(r.ratingSurface(h,observer.me),other.me);
        let saved;
        window.FlexcapadesStore={findProfileByUuid:()=>"mine",getProfile:()=>({}),
            saveProfile:(pid,value)=>{saved=value.ratings;}};
        await observer.handle(data);
        assert.deepEqual(saved,{"private-topic":{a:7}});
        observer.members[other.me].authority="new-device";
        assert.deepEqual(r.syncPeers(observer,uuid1),[]);
    } finally {global.fetch=oldFetch;delete window.FlexcapadesStore;}
});
test("unrostered open door, named guest policy and full roster do not grant spare slots",()=>{
    const h=host();
    const unnamed=join(h,"unsigned",90,null,{name:"Guest"});
    assert.equal(unnamed.admitted,false);
    assert.equal(h.admit(unnamed.id),false);
    h.info.approval=false;
    r.savePreregistered([]);
    assert.ok(join(h,"open",5).admitted);
    r.savePreregistered([1,2,3,4].map(i=>({name:"Member "+i,profileUuid:uuid(i),roomCode:"TEST"})));
    const over=join(h,"over",6);
    assert.equal(over.waitingReason,"room-full");
    assert.equal(h.admit(over.id),false);
    assert.equal(r.inviteRosterMember(h,over.id),false);
    assert.equal(r.roomCapState(h).count,6); // 4 staged + guest + host
    assert.equal(r.roomCapState(h).guestCount,1);
});
