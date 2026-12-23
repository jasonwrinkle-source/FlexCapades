const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../app/js/modules/10h-sentinel-room.js");
const {bridge} = require("../scripts/private-room-mcp.cjs");

test("local facilitator encrypts before transport, retries identically, reads only the intended reply", async () => {
    const endpoint = await api.deviceEndpoint(), x = {endpoint};
    assert.equal(endpoint.privateKey.extractable,false);
    const params = {room_binding:"fixture",audience:"recipient",recipient_code:endpoint.id};
    const data = {...params,op:"create",id:"hidden-id",request_id:"hidden-request",expected_revision:0,
        title:"hidden-title",text:"hidden-body",kind:"question"};
    const sent = [], events = [];
    const call = bridge(async (name,args) => {
        assert.doesNotMatch(JSON.stringify(args),/hidden-/);
        assert.equal(args.recipient_code,endpoint.address);
        if (name==="interaction_events") return {events};
        sent.push(args);
        return {accepted:true};
    });
    const receipt = await call("interaction_write",data);
    await call("interaction_write",data);
    assert.deepEqual(sent[0],sent[1]);
    await assert.rejects(call("interaction_write",{...data,text:"changed"}));
    const {id,box} = sent[0];
    const card = {id,box,revision:1,status:"open"};
    const [opened] = await api.openPrivateCards(x,[card]);
    assert.equal(opened.text,data.text);
    assert.equal(receipt.verification,x.verify);
    assert.equal((await api.openPrivateCards(x,[{...card,status:"closed",revision:2}]))[0].text,data.text);
    const answer = await api.devicePack(endpoint,x.peer,"recipient-reply",id,1,"hidden-response");
    events.push({id,revision:1,disclose_to:"facilitator",answer});
    assert.equal((await call("interaction_events",params)).events[0].answer,"hidden-response");
    await assert.rejects(api.openPrivateCards({endpoint:await api.deviceEndpoint()},[card]));
    for (const patch of [{id:"different"},{revision:2},{box:null}])
        await assert.rejects(api.openPrivateCards(x,[{...card,...patch}]));
    const replacement = await api.deviceEndpoint();
    const changed = await api.devicePack(replacement,endpoint.id,"card",id,1,opened);
    await assert.rejects(api.openPrivateCards(x,[{...card,box:changed}]));
    assert.equal(x.peer,box.sender);
});

test("creator-only responses on public cards stay sealed",async () => {
    let wire;
    const events = [], call = bridge(async (name,args) => {
        if(name==="interaction_events") return {events};
        wire=args;
        return {accepted:true};
    });
    const params={room_binding:"fixture",audience:"party"};
    await call("interaction_write",{...params,op:"create",expected_revision:0,id:"choice",request_id:"first",
        kind:"choice",rows:["A","B"],title:"Question",text:"Pick one"});
    const answer=await api.devicePack(await api.deviceEndpoint(),wire.reply_key,"party-reply",wire.id,1,0);
    events.push({id:wire.id,revision:1,disclose_to:"facilitator",answer});
    assert.equal((await call("interaction_events",params)).events[0].answer,0);
    events[0].answer="plaintext";
    await assert.rejects(call("interaction_events",params));
});

test("direct room messages require the pairwise key and bound route",async () => {
    const s=new api.Session("client"), host=await api.makeKeyPair();
    s.pair=await api.makeKeyPair();
    s.code="room";
    s.hostId="host";
    s.info={hostPub:await api.exportPub(host)};
    s.key=await api.importRoomKey("A".repeat(43));
    let count=0;
    s.apply=()=>count++;
    s.onChange=()=>{};
    const pairKey=await api.pairwiseKey(host.privateKey,await api.exportPub(s.pair));
    for(const kind of ["whisper","ix-offer","ix-request"]) {
        const route={kind,from:"host",to:s.me};
        const payload={text:"private",_route:[s.code,"host",s.me,kind]};
        await assert.rejects(s.post(kind,payload,"host"));
        await s.handle({...route,...await api.seal(s.key,payload)});
        await s.handle({...route,...await api.seal(pairKey,{...payload,_route:[]})});
        assert.equal(count,0);
        await s.handle({...route,...await api.seal(pairKey,payload)});
        assert.equal(count,1);
        count=0;
    }
});

test("browser question and targeted answer use only the sealed phone relay, without MCP",async () => {
    const src=require("node:fs").readFileSync("app/js/modules/10h0-sentinel-helpers.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h1-sentinel-door.js","utf8")+
        (require("node:fs").readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h2-sentinel-agenda.js","utf8"))+
        require("node:fs").readFileSync("app/js/modules/10h3-sentinel-receipt.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h11-sentinel-synthesis.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h10-sentinel-breakout.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h9-sentinel-share-consent.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h8-sentinel-crypto.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h4-conversational-ledger.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h5-group-consent-charter.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h6-changed-mind.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h7-group-carryover.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h12-sentinel-arrange.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h13-sentinel-voice-runtime.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h14-sentinel-agenda-play.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h15-sentinel-livekit.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h16-sentinel-guide-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h17-sentinel-transcript-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h18-sentinel-respond-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h19-sentinel-voice-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h20-sentinel-members-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h21-sentinel-sharing-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h22-sentinel-floor-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h23-sentinel-live-panels.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h24-sentinel-group-overlay-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h25-sentinel-pulse-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h26-sentinel-tabletop-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h27-sentinel-breakout-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h28-sentinel-identity-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h29-sentinel-reason-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h30-sentinel-consent-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h31-sentinel-followup-mcp-render.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h32-sentinel-canonical.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h33-sentinel-whisper-tabletop.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h34-sentinel-reason-actions.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h35-sentinel-prompt-text.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h36-sentinel-config.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h37-sentinel-profile-sync.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h38-sentinel-session.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h39-sentinel-collect-agenda.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h40-sentinel-join.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h41-sentinel-wire.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h42-sentinel-flow.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h43-sentinel-mcp-binding.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h44-sentinel-host-assignment.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h45-sentinel-voice-nudge-counters.js","utf8")+
        (require("node:fs").readFileSync("app/js/modules/10h46a-sentinel-own-profile.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h46b-sentinel-preregistration.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h46-sentinel-own-profile-prereg.js","utf8"))+
        require("node:fs").readFileSync("app/js/modules/10h47-sentinel-build-ui-device.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h48-sentinel-start-lookup-join.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h49-sentinel-focus-advance.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h50-sentinel-share-comment-private.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h51-sentinel-lost-pulse.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h52-sentinel-floor-actions.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h53-sentinel-followup-pause-llm.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h54-sentinel-captions-breakout.js","utf8")+
        (require("node:fs").readFileSync("app/js/modules/10h55a-sentinel-ix-cards.js","utf8") + require("node:fs").readFileSync("app/js/modules/10h55-sentinel-live-core.js","utf8"))+
        require("node:fs").readFileSync("app/js/modules/10h56-sentinel-wiring-a.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h57-sentinel-wiring-b.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h58-sentinel-wiring-c.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h59-sentinel-wiring-d.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h60-sentinel-export-api.js","utf8")+
        require("node:fs").readFileSync("app/js/modules/10h-sentinel-room.js","utf8")
            .replace("module.exports = api;","module.exports = {api,sendWhisper:_scope.sendWhisper,messageHtml:_scope.messageHtml};");
    const envelopes=[];
    const context={module:{exports:{}},crypto,TextEncoder,TextDecoder,URL,btoa,atob,
        fetch:async (url,req)=>{
            assert.doesNotMatch(req.body,/sample-secret/);
            const env=JSON.parse(req.body);
            assert.equal(env.kind,"whisper");
            envelopes.push(env);
            return {status:200,json:async()=>({ok:true})};
        }};
    require("node:vm").runInNewContext(src,context);
    context.window={location:{href:"https://example.invalid/"}};
    const {api:room,sendWhisper,messageHtml}=context.module.exports;
    const host=new room.Session("host"), guest=new room.Session("client");
    host.pair=await room.makeKeyPair();
    guest.pair=await room.makeKeyPair();
    guest.admitted=true;
    guest.hostId=host.hostId=host.me;
    guest.info={hostPub:await room.exportPub(host.pair)};
    host.members[guest.me]={admitted:true,name:"Guest",pub:await room.exportPub(guest.pair)};
    room._ui.session=host;
    assert.doesNotMatch(messageHtml(host),/Ask privately/);
    assert.match(messageHtml(host),/Private word:/);
    assert.match(messageHtml(host),/Steward/);
    assert.match(messageHtml(host),/Host \+ facilitator/);
    assert.ok((await sendWhisper(guest.me,"<sample-secret>",true)).ok);
    await guest.handle(envelopes[0]);
    const q=guest.whispers[0];
    assert.equal(q.text,"<sample-secret>");
    assert.match(messageHtml(guest),/Reply only to/);
    assert.doesNotMatch(messageHtml(guest),/<sample-secret>/);
    room._ui.session=guest;
    assert.equal((await sendWhisper("other","sample-secret",false,q)).ok,false);
    assert.ok((await sendWhisper(host.me,"sample-secret reply",false,q)).ok);
    assert.equal(envelopes.length,2);
    await host.handle(envelopes[1]);
    assert.equal(host.whispers[1].replyTo,q.clientId);
    assert.equal(host.whispers[1].text,"sample-secret reply");
});

test("bridge forwards quorum and polls delivery with the wire ID",async()=>{
    const sent=[];
    const local=bridge(async (_,args)=>{sent.push(args);return {delivery:"queued"};});
    const base={room_binding:"fixture",audience:"party",id:"poll",expected_revision:0,
        request_id:"A",op:"create",kind:"question",release:"together",title:"Vote",text:"Pick"};
    await assert.rejects(local("interaction_write",base));
    await local("interaction_write",{...base,expected_count:3});
    assert.equal(sent[0].expected_count,3);
    const status=await local("interaction_write",{...base,op:"status",request_id:"B",expected_revision:1});
    assert.equal(status.id,"poll");
    assert.equal(sent[1].id,sent[0].id);
    assert.equal(sent[1].text,undefined);
    await local("interaction_write",{...base,op:"close",expected_revision:1,request_id:"C",host_override:true});
    assert.equal(sent[2].host_override,true);
});

test("local stdio discovery targets the direct PHP route and rejects redirects",()=>{
    const {execFileSync}=require("node:child_process");
    const script=`
        global.fetch=async(url,init)=>{
            if(url!=="https://capades.io/mcp/mcp.php" || init.redirect!=="error") throw Error();
            return {ok:true,json:async()=>({result:{tools:["bind_room","interaction_write","interaction_events"].map(name=>({
                name,inputSchema:{properties:{box:{}}}
            }))}})};
        };
        require("node:module").runMain();
    `;
    const line=execFileSync(process.execPath,["-e",script,require.resolve("../scripts/private-room-mcp.cjs")],
        {input:'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n',env:{...process.env,CAPADES_MCP_TOKEN:"fixture"}});
    assert.equal(JSON.parse(line).result.tools.length,3);
});
